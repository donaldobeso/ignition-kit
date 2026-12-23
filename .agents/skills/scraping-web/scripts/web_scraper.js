#!/usr/bin/env node
/**
 * Zero-dependency Web Scraper & Search Fallback (Node.js Standard Library)
 * Commands: scrape <url>, search <query>, check <url>
 */

const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const dns = require('node:dns');
const url = require('node:url');
const { cleanHtmlToMarkdown } = require('./html_cleaner');

const blockList = new net.BlockList();
[
  ['0.0.0.0', 8, 'ipv4'], ['10.0.0.0', 8, 'ipv4'], ['100.64.0.0', 10, 'ipv4'],
  ['127.0.0.0', 8, 'ipv4'], ['169.254.0.0', 16, 'ipv4'], ['172.16.0.0', 12, 'ipv4'],
  ['192.0.0.0', 24, 'ipv4'], ['192.0.2.0', 24, 'ipv4'], ['192.168.0.0', 16, 'ipv4'],
  ['198.18.0.0', 15, 'ipv4'], ['198.51.100.0', 24, 'ipv4'], ['203.0.113.0', 24, 'ipv4'],
  ['224.0.0.0', 4, 'ipv4'], ['240.0.0.0', 4, 'ipv4'],
  ['fc00::', 7, 'ipv6'], ['fe80::', 10, 'ipv6'], ['2001::', 32, 'ipv6'], ['ff00::', 8, 'ipv6'],
].forEach(([addr, prefix, fam]) => blockList.addSubnet(addr, prefix, fam));
['255.255.255.255', '::', '::1'].forEach(addr => blockList.addAddress(addr, addr.includes(':') ? 'ipv6' : 'ipv4'));

function extractEmbeddedIpv4(ip) {
  if (net.isIPv4(ip)) return ip;
  if (!net.isIPv6(ip)) return null;
  const dotted = ip.match(/:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (dotted) return dotted[1];
  const hex = ip.match(/^(?:::ffff:(?:0:)?|64:ff9b::)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i) || ip.match(/^2002:([0-9a-f]{1,4}):([0-9a-f]{1,4}):/i);
  if (hex) {
    const h = parseInt(hex[1], 16), l = parseInt(hex[2], 16);
    return `${(h >> 8) & 0xff}.${h & 0xff}.${(l >> 8) & 0xff}.${l & 0xff}`;
  }
  return null;
}

function isBlockedIp(ip) {
  const emb = extractEmbeddedIpv4(ip);
  if (emb && blockList.check(emb, 'ipv4')) return true;
  return (net.isIPv4(ip) && blockList.check(ip, 'ipv4')) || (net.isIPv6(ip) && blockList.check(ip, 'ipv6'));
}

function safeLookup(hostname, options, callback) {
  dns.lookup(hostname, { all: true }, (err, addresses) => {
    if (err) return callback(err);
    for (const rec of addresses) {
      if (isBlockedIp(rec.address)) {
        return callback(new Error(`SSRF Blocked at socket lookup: [${rec.address}]`));
      }
    }
    const first = addresses[0];
    if (options && options.all) return callback(null, addresses);
    return callback(null, first.address, first.family);
  });
}

async function validateUrlSafety(targetUrl) {
  let parsed;
  try { parsed = new url.URL(targetUrl); } catch { throw new Error(`Invalid URL: ${targetUrl}`); }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`Unsupported protocol [${parsed.protocol}]. Only http: and https: permitted.`);
  }
  const cleanHost = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (cleanHost === 'localhost' || cleanHost.endsWith('.localhost') || cleanHost.endsWith('.local')) {
    throw new Error(`SSRF Blocked: Localhost access forbidden [${cleanHost}]`);
  }
  if (net.isIP(cleanHost)) {
    if (isBlockedIp(cleanHost)) throw new Error(`SSRF Blocked: Private or reserved IP [${cleanHost}]`);
    return parsed;
  }
  try {
    const records = await dns.promises.lookup(cleanHost, { all: true });
    if (!records || records.length === 0) throw new Error(`DNS Resolution failed: no records found for [${cleanHost}]`);
    for (const rec of records) {
      if (isBlockedIp(rec.address)) throw new Error(`SSRF Blocked: Host resolves to private IP [${rec.address}]`);
    }
  } catch (err) {
    throw new Error(err.message.includes('SSRF Blocked') ? err.message : `DNS Resolution Error for [${cleanHost}]: ${err.message}`);
  }
  return parsed;
}

async function fetchPage(targetUrl, timeoutMs = 15000, redirectsLeft = 5) {
  const parsed = await validateUrlSafety(targetUrl);
  return new Promise((resolve, reject) => {
    const client = parsed.protocol === 'https:' ? https : http;
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    };
    const req = client.get(parsed, { headers, lookup: safeLookup }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        if (redirectsLeft <= 0) return reject(new Error('Redirect Error: Maximum redirect depth (5) exceeded.'));
        const nextUrl = new url.URL(res.headers.location, targetUrl).href;
        return resolve(fetchPage(nextUrl, timeoutMs, redirectsLeft - 1));
      }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', c => { data += c; });
      res.on('end', () => resolve({ statusCode: res.statusCode || 200, headers: res.headers, url: targetUrl, html: data }));
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => { req.destroy(); reject(new Error('Request timed out')); });
  });
}

function searchLite(query, limit = 5) {
  return new Promise((resolve, reject) => {
    const postData = `q=${encodeURIComponent(query)}`;
    const parsed = new url.URL('https://lite.duckduckgo.com/lite/');
    const options = {
      method: 'POST',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
        'Accept': 'text/html',
      }
    };
    const req = https.request(parsed, options, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => {
        const results = [];
        const linkRegex = /<a\b(?=[^>]*class=['"]result-link['"])(?=[^>]*href=['"]([^'"]+)['"])[^>]*>([\s\S]*?)<\/a>/gi;
        const snippetRegex = /<td[^>]*class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/gi;
        const links = [], snips = [];
        let lm, sm;
        while ((lm = linkRegex.exec(data)) !== null) links.push({ url: lm[1], title: lm[2].replace(/<[^>]+>/g, '').trim() });
        while ((sm = snippetRegex.exec(data)) !== null) snips.push(sm[1].replace(/<[^>]+>/g, '').trim());
        for (let i = 0; i < Math.min(links.length, limit); i++) {
          results.push({ title: links[i].title, url: links[i].url, snippet: snips[i] || '' });
        }
        resolve(results);
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || ['--help', '-h'].includes(command)) {
    console.log('\nUsage:\n  node web_scraper.js scrape <url> [--format markdown|json|raw]\n  node web_scraper.js search <query> [--limit 5]\n  node web_scraper.js check <url>\n');
    process.exit(0);
  }

  try {
    if (command === 'check') {
      const targetUrl = args[1];
      if (!targetUrl) throw new Error('URL required.');
      await validateUrlSafety(targetUrl);
      console.log(JSON.stringify({ safe: true, url: targetUrl }));
    } else if (command === 'search') {
      const query = args[1];
      if (!query) throw new Error('Search query required.');
      const limitIdx = args.indexOf('--limit');
      const limit = limitIdx !== -1 ? parseInt(args[limitIdx + 1], 10) : 5;
      const results = await searchLite(query, limit);
      console.log(JSON.stringify({ total_found: results.length, results }, null, 2));
    } else if (command === 'scrape') {
      const targetUrl = args[1];
      if (!targetUrl) throw new Error('URL required.');
      const formatIdx = args.indexOf('--format');
      const format = formatIdx !== -1 ? args[formatIdx + 1] : 'markdown';

      const res = await fetchPage(targetUrl);
      const isChallenge = [403, 503].includes(res.statusCode) || res.html.includes('Cloudflare') || res.html.includes('Just a moment...');

      if (format === 'raw') {
        process.stdout.write(res.html);
      } else if (format === 'json') {
        console.log(JSON.stringify({ url: res.url, statusCode: res.statusCode, isBlocked: isChallenge, markdown: cleanHtmlToMarkdown(res.html, targetUrl) }, null, 2));
      } else {
        if (isChallenge) console.error('[BLOCKED] Target returned an access restriction or anti-bot block (403/503). Stop and report to the user.');
        console.log(cleanHtmlToMarkdown(res.html, targetUrl));
      }
    } else {
      console.error(`Unknown command: ${command}`);
      process.exit(1);
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

main();
