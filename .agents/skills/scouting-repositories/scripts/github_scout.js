#!/usr/bin/env node
/**
 * Zero-clone GitHub scout CLI V2.0 (Node.js standard library)
 * Subcommands: doctor, search, code, inspect, issues, advisories, raw
 * Features automatic 3-layer degradation notifications.
 */

const api = require('./github_api');

function notifyDegradation(transition, reason, accomplished, recovery, fallbackCmd) {
  const alert = {
    _degradation_alert: true,
    transition,
    reason,
    accomplished_so_far: accomplished,
    capabilities: transition.includes('L2') 
      ? ['Repo search (60 req/hr)', 'Repo inspect', 'Unmetered CDN raw fetches']
      : ['Unmetered CDN raw fetches', 'Web search fallback', 'web_scraper.js scraping'],
    limitations: transition.includes('L2')
      ? ['Direct code search requires authentication', '60 req/hr pool']
      : ['Zero GitHub API quota remaining'],
    recovery_guidance: recovery,
    suggested_fallback: fallbackCmd,
  };
  console.error('\n' + JSON.stringify(alert, null, 2) + '\n');
}

async function handleApiError(err, context) {
  const isAuth = api.isAuthenticated();
  const status = err.statusCode || (err.message.includes('403') ? 403 : (err.message.includes('401') ? 401 : null));

  if (status === 401 || (status === 403 && !isAuth && context.cmd === 'code')) {
    notifyDegradation(
      'L1 (Authenticated) -> L2 (Unauthenticated)',
      'GitHub Code Search requires active authentication.',
      `Targeted query: "${context.query || context.repo}"`,
      'Set GITHUB_TOKEN (env or .env) or sign in via gh auth login to recover to L1 (5,000 req/hr + Code Search).',
      `node "<skill-path>/../scraping-web/scripts/web_scraper.js" scrape "https://github.com/search?q=${encodeURIComponent(context.query || '')}&type=code"`
    );
    process.exit(0);
  }

  if (status === 403 && err.message.toLowerCase().includes('rate limit')) {
    notifyDegradation(
      isAuth ? 'L1 -> L3 (Token Quota Exhausted)' : 'L2 -> L3 (Unauthenticated Pool Exhausted)',
      'GitHub API rate limit exhausted (0 remaining).',
      `Attempted: ${context.cmd} on ${context.query || context.repo}`,
      isAuth ? 'Wait for hourly reset.' : 'Set GITHUB_TOKEN (env or .env) or sign in via gh auth login to gain 5,000 req/hr immediately.',
      context.repo ? `node "<skill-path>/../scraping-web/scripts/web_scraper.js" scrape "https://github.com/${context.repo}"` : 'Use web search fallback.'
    );
    process.exit(0);
  }

  console.error(err.message);
  process.exit(1);
}

function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      flags[key] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true;
    }
  }
  return flags;
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === '--help' || command === '-h') {
    console.log(`
Usage: node github_scout.js <command> [arguments] [options]

Commands:
  doctor                                Check rate limits and active layer (L1/L2/L3)
  search <query> [--sort <stars|updated>] [--limit <n>]
  code <query> [--lang <lang>] [--path <path>] [--repo <repo>] [--limit <n>]
  inspect <owner/repo>                  Inspect metadata, branch, file tree, commits
  issues <owner/repo> [--limit <n>]     Audit open/closed issues and maintenance
  advisories <query> [--ecosystem <eco>] [--limit <n>] Audit security advisories and CVEs
  ref <owner/repo> [tag-or-ref]         Resolve release/tag/ref to 40-char commit SHA
  raw <owner/repo> <file_path> [branch] Fetch unmetered raw file content via CDN
`);
    process.exit(0);
  }

  const flags = parseFlags(args.slice(1));

  try {
    if (command === 'doctor') {
      const status = await api.checkRateLimit();
      console.log(JSON.stringify(status, null, 2));
    } else if (command === 'search') {
      const query = args[1];
      if (!query) throw new Error('Search query required.');
      const items = await api.searchRepositories(query, flags.sort || 'stars', parseInt(flags.limit || 10, 10));
      console.log(JSON.stringify({ total_found: items.length, items }, null, 2));
    } else if (command === 'code') {
      const query = args[1];
      if (!query) throw new Error('Code search query required.');
      const items = await api.searchCode(query, flags, parseInt(flags.limit || 10, 10));
      console.log(JSON.stringify({ total_found: items.length, items }, null, 2));
    } else if (command === 'inspect') {
      const repo = args[1];
      if (!repo) throw new Error('owner/repo required.');
      const result = await api.inspectRepo(repo);
      console.log(JSON.stringify(result, null, 2));
    } else if (command === 'issues') {
      const repo = args[1];
      if (!repo) throw new Error('owner/repo required.');
      const issues = await api.getIssues(repo, parseInt(flags.limit || 10, 10));
      console.log(JSON.stringify({ total_found: issues.length, issues }, null, 2));
    } else if (command === 'advisories') {
      const query = args[1];
      if (!query) throw new Error('Package name or keyword required.');
      const advs = await api.getAdvisories(query, parseInt(flags.limit || 5, 10), flags.ecosystem);
      console.log(JSON.stringify({ total_found: advs.length, advisories: advs }, null, 2));
    } else if (command === 'ref') {
      const repo = args[1];
      if (!repo) throw new Error('owner/repo required.');
      const refInfo = await api.resolveRef(repo, args[2]);
      console.log(JSON.stringify(refInfo, null, 2));
    } else if (command === 'raw') {
      const repo = args[1];
      const filePath = args[2];
      if (!repo || !filePath) throw new Error('owner/repo and file_path required.');
      const content = await api.fetchRaw(repo, filePath, args[3]);
      process.stdout.write(content);
    } else {
      console.error(`Unknown command: ${command}`);
      process.exit(1);
    }
  } catch (err) {
    await handleApiError(err, { cmd: command, query: args[1], repo: args[1] });
  }
}

main();
