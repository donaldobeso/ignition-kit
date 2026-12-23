#!/usr/bin/env node
/**
 * Zero-Dependency Local Radar Search & Smart Monitoring CLI
 * Usage:
 *   node scripts/radar.js [<query>] [--category <slug>] [--list] [--check-links] [--report-json <path>]
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFile, execFileSync } = require('node:child_process');

const radarDir = path.resolve(__dirname, '..', 'radar');
const CONCURRENCY = 6;
const TIMEOUT_MS = 10000;
const STALE_MONTHS = 18;
const VERIFY_MAX_MONTHS = 6;
const GH_REPO_RE = /^https:\/\/github\.com\/([^/\s]+)\/([^/\s#?]+)\/?$/;

const usage = `
Usage:
  node scripts/radar.js [<query>] [options]

Options:
  --category <slug>     Limit search or health check to one category file
  --list                List all radar categories and entry counts
  --check-links         Verify HTTPS URLs, Repo health, and Verified dates
  --report-json <path>  Write structured JSON report when running --check-links
  --help, -h            Show this help message
`.trim();

let cachedGhAuth;

function hasGhAuth() {
  if (cachedGhAuth !== undefined) return cachedGhAuth;
  try {
    execFileSync('gh', ['auth', 'status'], { stdio: 'ignore', timeout: 5000 });
    cachedGhAuth = true;
  } catch {
    cachedGhAuth = false;
  }
  return cachedGhAuth;
}

function parseArgs(argv) {
  const opts = { query: null, category: null, list: false, checkLinks: false, reportJson: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--list') opts.list = true;
    else if (arg === '--check-links') opts.checkLinks = true;
    else if (arg === '--category' || arg.startsWith('--category=')) {
      const val = arg.includes('=') ? arg.slice('--category='.length) : argv[++i];
      if (!val) throw new Error('Missing value for --category');
      opts.category = val.replace(/\.md$/, '');
    } else if (arg === '--report-json' || arg.startsWith('--report-json=')) {
      const val = arg.includes('=') ? arg.slice('--report-json='.length) : argv[++i];
      if (!val) throw new Error('Missing value for --report-json');
      opts.reportJson = val;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown flag: ${arg}`);
    } else {
      opts.query = opts.query ? `${opts.query} ${arg}` : arg;
    }
  }
  return opts;
}

function finalizeEntry(entry) {
  const repoMatch = entry.lines.map((l) => l.match(/^\s*-\s+\*\*Repo:\*\*\s+([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/)).find(Boolean);
  const urlRepo = entry.url.match(GH_REPO_RE);
  const verMatch = entry.lines.map((l) => l.match(/^\s*-\s+\*\*Verified:\*\*\s+(\d{4}-\d{2})/)).find(Boolean);
  return {
    ...entry,
    repo: repoMatch ? repoMatch[1] : (urlRepo ? `${urlRepo[1]}/${urlRepo[2]}` : null),
    verified: verMatch ? verMatch[1] : null,
  };
}

function loadCategories() {
  if (!fs.existsSync(radarDir)) return [];
  return fs.readdirSync(radarDir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
    .map((file) => {
      const slug = file.replace(/\.md$/, '');
      const lines = fs.readFileSync(path.join(radarDir, file), 'utf8').split(/\r?\n/);
      const entries = [];
      let section = 'Uncategorized';
      let current = null;

      for (const line of lines) {
        const heading = line.match(/^##\s+(.+)/);
        if (heading) {
          if (current) { entries.push(finalizeEntry(current)); current = null; }
          section = heading[1].trim();
          continue;
        }
        const start = line.match(/^-\s+\*\*\[([^\]]+)\]\((https:\/\/[^)\s]+)\)\*\*/);
        if (start) {
          if (current) entries.push(finalizeEntry(current));
          current = { category: slug, section, title: start[1], url: start[2], lines: [line] };
        } else if (current && (/^\s+/.test(line) || line === '')) {
          if (line !== '') current.lines.push(line);
        } else if (current) {
          entries.push(finalizeEntry(current));
          current = null;
        }
      }
      if (current) entries.push(finalizeEntry(current));
      return { slug, entries };
    });
}

async function fetchWithTimeout(url, method) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      method,
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'User-Agent': 'IgnitionKit-RadarCheck/2.0' },
    });
  } finally {
    clearTimeout(timer);
  }
}

function fetchRepoViaGh(ownerRepo) {
  return new Promise((resolve) => {
    execFile('gh', ['api', `repos/${ownerRepo}`], { timeout: TIMEOUT_MS, maxBuffer: 5 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        const match = `${stderr || ''}\n${err.message || ''}`.match(/HTTP (\d{3})/);
        return resolve({ status: match ? Number(match[1]) : 500, data: null, error: (stderr || err.message).trim() });
      }
      try {
        resolve({ status: 200, data: JSON.parse(stdout), error: null });
      } catch (parseErr) {
        resolve({ status: 500, data: null, error: parseErr.message });
      }
    });
  });
}

async function fetchRepoData(ownerRepo) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token && hasGhAuth()) return fetchRepoViaGh(ownerRepo);

  const headers = { 'User-Agent': 'IgnitionKit-RadarCheck/2.0', Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`https://api.github.com/repos/${ownerRepo}`, { headers, signal: ctrl.signal });
    const data = res.ok ? await res.json() : null;
    return { status: res.status, data, error: res.ok ? null : `GitHub API ${res.status}` };
  } catch (err) {
    return { status: 0, data: null, error: err.cause?.code || err.message };
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(items, fn) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < items.length) results.push(await fn(items[idx++]));
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));
  return results;
}

async function checkOneUrl(target) {
  try {
    let res = await fetchWithTimeout(target, 'HEAD');
    if ([403, 405, 501].includes(res.status)) res = await fetchWithTimeout(target, 'GET');
    if (res.status === 403 || res.status === 429) {
      return { url: target, status: 'WARN', actionable: false, detail: `HTTP ${res.status} (automated access restricted; verify in browser)` };
    }
    if (res.status >= 400) {
      return { url: target, status: 'FAIL', actionable: true, detail: `HTTP ${res.status}` };
    }
    return { url: target, status: 'OK', actionable: false, detail: `HTTP ${res.status}` };
  } catch (err) {
    return { url: target, status: 'FAIL', actionable: true, detail: err.cause?.code || err.message };
  }
}

async function checkOneRepo(ownerRepo) {
  const { status, data, error } = await fetchRepoData(ownerRepo);
  if (status === 404) return { repo: ownerRepo, status: 'FAIL', actionable: true, detail: 'repo not found (404)' };
  if (status === 403 || status === 429) return { repo: ownerRepo, status: 'SKIP', actionable: false, detail: 'GitHub API rate-limited' };
  if (status !== 200 || !data) return { repo: ownerRepo, status: 'WARN', actionable: true, detail: error || `GitHub API ${status}` };
  if (data.archived) return { repo: ownerRepo, status: 'WARN', actionable: true, detail: 'repo archived' };
  if (data.pushed_at) {
    const ageMonths = (Date.now() - Date.parse(data.pushed_at)) / (1000 * 60 * 60 * 24 * 30.44);
    const pushed = data.pushed_at.slice(0, 10);
    if (ageMonths > STALE_MONTHS) {
      return { repo: ownerRepo, status: 'WARN', actionable: true, detail: `last push ${pushed} (>${STALE_MONTHS}mo)` };
    }
    return { repo: ownerRepo, status: 'OK', actionable: false, detail: `last push ${pushed}` };
  }
  return { repo: ownerRepo, status: 'OK', actionable: false, detail: 'active' };
}

function checkVerifiedDates(entries) {
  const now = new Date();
  const nowTotal = now.getUTCFullYear() * 12 + (now.getUTCMonth() + 1);
  const seen = new Set();
  const overdue = [];
  for (const e of entries) {
    const key = `${e.category}|${e.title}|${e.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!e.verified) {
      overdue.push({ kind: 'verified', status: 'WARN', actionable: true, category: e.category, title: e.title, url: e.url, verified: 'missing', detail: 'missing Verified: YYYY-MM stamp' });
      continue;
    }
    const [y, m] = e.verified.split('-').map(Number);
    const elapsed = nowTotal - (y * 12 + m);
    if (elapsed > VERIFY_MAX_MONTHS) {
      overdue.push({ kind: 'verified', status: 'WARN', actionable: true, category: e.category, title: e.title, url: e.url, verified: e.verified, detail: `verified ${elapsed}mo ago (>${VERIFY_MAX_MONTHS}mo)` });
    }
  }
  return overdue;
}

async function runLinkCheck(categories, reportJsonPath) {
  const allEntries = categories.flatMap((c) => c.entries);
  const urls = [...new Set(allEntries.map((e) => e.url))];
  const repos = [...new Set(allEntries.map((e) => e.repo).filter(Boolean))];

  const urlResults = await runPool(urls, checkOneUrl);
  const repoResults = await runPool(repos, checkOneRepo);
  const overdue = checkVerifiedDates(allEntries);

  const actionable = [
    ...urlResults.filter((r) => r.actionable).map((r) => ({ kind: 'url', status: r.status, target: r.url, detail: r.detail })),
    ...repoResults.filter((r) => r.actionable).map((r) => ({ kind: 'repo', status: r.status, target: r.repo, detail: r.detail })),
    ...overdue.map((o) => ({ kind: 'verified', status: o.status, target: `${o.category}: ${o.title}`, url: o.url, verified: o.verified, detail: o.detail })),
  ];

  const counts = {
    urls: urlResults.length,
    repos: repoResults.length,
    ok: urlResults.filter((r) => r.status === 'OK').length + repoResults.filter((r) => r.status === 'OK').length,
    warn: urlResults.filter((r) => r.status === 'WARN').length + repoResults.filter((r) => r.status === 'WARN').length,
    fail: urlResults.filter((r) => r.status === 'FAIL').length + repoResults.filter((r) => r.status === 'FAIL').length,
    skipped: repoResults.filter((r) => r.status === 'SKIP').length,
    review_due: overdue.length,
    actionable: actionable.length,
  };

  for (const r of urlResults) console.log(`URL   ${r.status.padEnd(4)}  ${r.url}  (${r.detail})`);
  for (const r of repoResults) console.log(`REPO  ${r.status.padEnd(4)}  ${r.repo}  (${r.detail})`);
  for (const o of overdue) console.log(`DATE  WARN  ${o.category}: ${o.title}  (${o.detail})`);

  const summary = `Checked ${counts.urls} URLs, ${counts.repos} repos — OK: ${counts.ok}, WARN: ${counts.warn}, FAIL: ${counts.fail}, Review due: ${counts.review_due}, Actionable: ${counts.actionable}`;
  console.log(`\n${summary}`);

  if (reportJsonPath) {
    const payload = { checkedAt: new Date().toISOString(), summary, counts, urls: urlResults, repos: repoResults, overdue, actionable };
    fs.mkdirSync(path.dirname(path.resolve(reportJsonPath)), { recursive: true });
    fs.writeFileSync(reportJsonPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const issues = [
      ...urlResults.filter((r) => r.status !== 'OK').map((r) => `- **URL ${r.status}** ${r.url} (${r.detail})${r.actionable ? '' : ' — *informational*'}`),
      ...repoResults.filter((r) => r.status !== 'OK').map((r) => `- **REPO ${r.status}** \`${r.repo}\` (${r.detail})`),
      ...overdue.map((o) => `- **REVIEW DUE** ${o.category}: ${o.title} (${o.detail})`),
    ];
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, ['### Radar Health Summary', '', summary, '', ...issues, ''].join('\n'), 'utf8');
  }
  process.exit(counts.fail > 0 ? 1 : 0);
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}\n\n${usage}`);
    process.exit(1);
  }
  if (opts.help) { console.log(usage); process.exit(0); }

  const all = loadCategories();
  let selected = all;
  if (opts.category) {
    selected = all.filter((c) => c.slug === opts.category);
    if (selected.length === 0) {
      console.error(`Unknown category "${opts.category}". Valid: ${all.map((c) => c.slug).join(', ')}`);
      process.exit(1);
    }
  }

  if (opts.checkLinks) {
    await runLinkCheck(selected, opts.reportJson);
    return;
  }

  if (opts.list || (!opts.query && !opts.category)) {
    for (const c of all) {
      const curated = c.entries.filter((e) => /curated/i.test(e.section)).length;
      const hubs = c.entries.filter((e) => /discovery/i.test(e.section)).length;
      const repos = new Set(c.entries.map((e) => e.repo).filter(Boolean)).size;
      const uniq = new Set(c.entries.map((e) => e.url)).size;
      console.log(`${c.slug.padEnd(24)}  shortlist: ${String(curated).padStart(2)}  hubs: ${hubs}  repos: ${String(repos).padStart(2)}  urls: ${uniq}`);
    }
    return;
  }

  const q = (opts.query || '').toLowerCase();
  const matches = selected.flatMap((c) =>
    c.entries.filter((e) => !q || `${e.category} ${e.section} ${e.lines.join(' ')}`.toLowerCase().includes(q))
  );
  if (matches.length === 0) {
    console.log(`No radar entries matched "${opts.query || opts.category}".`);
    process.exit(0);
  }
  for (const m of matches) {
    console.log(`[${m.category} / ${m.section}]\n${m.lines.join('\n')}\n`);
  }
}

main();
