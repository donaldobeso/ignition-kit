/**
 * GitHub API Client (Zero-Dependency Node.js Standard Library)
 * Handles authenticated & unauthenticated requests, rate limits, and fallback degradation.
 */

const https = require('node:https');
const url = require('node:url');
const fs = require('node:fs');
const path = require('node:path');
const { execFile, execFileSync } = require('node:child_process');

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

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  const envDirs = [process.cwd(), path.resolve(__dirname, '../../../'), path.resolve(__dirname, '../../../../')];
  for (const dir of envDirs) {
    const p = path.join(dir, '.env');
    if (fs.existsSync(p)) {
      try {
        for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const [k, ...v] = trimmed.split('=');
          const key = k.trim();
          const val = v.join('=').trim().replace(/^["']|["']$/g, '');
          if ((key === 'GITHUB_TOKEN' || key === 'GH_TOKEN') && val) {
            process.env[key] = val;
            return val;
          }
        }
      } catch {}
    }
  }
  return null;
}

function isAuthenticated() {
  return Boolean(getToken()) || hasGhAuth();
}

function getHeaders() {
  const headers = {
    'User-Agent': 'IgnitionKit-RepoScout/2.0',
    'Accept': 'application/vnd.github.v3+json',
  };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `token ${token}`;
  }
  return headers;
}

function requestRaw(targetUrl, headers) {
  return new Promise((resolve, reject) => {
    const req = https.get(new url.URL(targetUrl), { headers }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve({ statusCode: res.statusCode || 200, data }));
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(); reject(new Error('Request timed out')); });
  });
}

function fetchViaGh(targetUrl) {
  const endpoint = targetUrl.slice('https://api.github.com/'.length);
  return new Promise((resolve, reject) => {
    execFile(
      'gh',
      ['api', '-H', 'Accept: application/vnd.github.v3+json', endpoint],
      { timeout: 15000, maxBuffer: 10 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          const detail = `${stderr || ''}\n${error.message || ''}`;
          const match = detail.match(/HTTP (\d{3})/);
          const statusCode = match ? Number(match[1]) : 500;
          const err = new Error(`GitHub API Error [${statusCode}]: ${(stderr || error.message).trim()}`);
          err.statusCode = statusCode;
          return reject(err);
        }
        try {
          resolve(JSON.parse(stdout));
        } catch (parseErr) {
          reject(parseErr);
        }
      }
    );
  });
}

async function fetchJson(targetUrl) {
  if (!getToken() && targetUrl.startsWith('https://api.github.com/') && hasGhAuth()) {
    return fetchViaGh(targetUrl);
  }
  const { statusCode, data } = await requestRaw(targetUrl, getHeaders());
  if (statusCode >= 400) {
    const err = new Error(`GitHub API Error [${statusCode}]`);
    err.statusCode = statusCode;
    try {
      const errJson = JSON.parse(data);
      err.message = `GitHub API Error [${statusCode}]: ${errJson.message || data}`;
      err.apiData = errJson;
    } catch {
      err.message = `GitHub API Error [${statusCode}]: ${data}`;
    }
    throw err;
  }
  return JSON.parse(data);
}

async function fetchText(targetUrl) {
  const { statusCode, data } = await requestRaw(targetUrl, { 'User-Agent': 'IgnitionKit-RepoScout/2.0' });
  if (statusCode >= 400) throw new Error(`Fetch error [${statusCode}]: ${data}`);
  return data;
}

async function checkRateLimit() {
  const authSource = getToken() ? 'token' : (hasGhAuth() ? 'gh_cli' : 'none');
  const data = await fetchJson('https://api.github.com/rate_limit');
  const core = data.resources?.core || {};
  const search = data.resources?.search || {};
  const codeSearch = data.resources?.code_search || {};
  const layer = authSource === 'gh_cli'
    ? 'L1 (Authenticated via gh CLI)'
    : authSource === 'token'
      ? 'L1 (Authenticated)'
      : ((core.remaining || 0) > 0 ? 'L2 (Unauthenticated)' : 'L3 (Zero Quota)');
  return {
    authenticated: authSource !== 'none',
    auth_source: authSource,
    rate_limit_total: core.limit || 0,
    rate_limit_remaining: core.remaining || 0,
    reset_timestamp: core.reset || 0,
    search_remaining: search.remaining || 0,
    code_search_remaining: codeSearch.remaining ?? 'N/A',
    status: (core.remaining || 0) > 5 ? 'HEALTHY' : 'RATE_LIMITED',
    layer,
  };
}

async function searchRepositories(query, sort = 'stars', limit = 10) {
  const safeQuery = encodeURIComponent(`${query} is:public`);
  const data = await fetchJson(`https://api.github.com/search/repositories?q=${safeQuery}&sort=${sort}&per_page=${limit}`);
  return (data.items || []).map(item => ({
    full_name: item.full_name, html_url: item.html_url, description: item.description,
    stars: item.stargazers_count, forks: item.forks_count, open_issues: item.open_issues_count,
    language: item.language, license: item.license?.spdx_id || null,
    updated_at: item.updated_at, pushed_at: item.pushed_at, topics: item.topics || [],
  }));
}

async function searchCode(query, qualifiers = {}, limit = 10) {
  let q = query;
  if (qualifiers.lang) q += ` language:${qualifiers.lang}`;
  if (qualifiers.path) q += ` path:${qualifiers.path}`;
  if (qualifiers.repo) q += ` repo:${qualifiers.repo}`;
  const data = await fetchJson(`https://api.github.com/search/code?q=${encodeURIComponent(q)}&per_page=${limit}`);
  return (data.items || []).map(item => ({
    name: item.name, path: item.path, repository: item.repository?.full_name,
    html_url: item.html_url, sha: item.sha,
  }));
}

async function inspectRepo(ownerRepo) {
  const meta = await fetchJson(`https://api.github.com/repos/${ownerRepo}`);
  const defaultBranch = meta.default_branch || 'main';
  let files = [], recentCommits = [];
  try {
    const treeData = await fetchJson(`https://api.github.com/repos/${ownerRepo}/git/trees/${defaultBranch}`);
    files = (treeData.tree || []).map(node => node.path);
  } catch {}
  try {
    const commits = await fetchJson(`https://api.github.com/repos/${ownerRepo}/commits?per_page=3`);
    recentCommits = (commits || []).map(c => ({
      date: c.commit?.committer?.date,
      message: (c.commit?.message || '').split('\n')[0],
    }));
  } catch {}
  return {
    full_name: meta.full_name, description: meta.description,
    stars: meta.stargazers_count, forks: meta.forks_count, open_issues: meta.open_issues_count,
    language: meta.language, license: meta.license?.spdx_id || null,
    default_branch: defaultBranch, created_at: meta.created_at,
    updated_at: meta.updated_at, pushed_at: meta.pushed_at,
    root_files: files, recent_commits: recentCommits,
  };
}

async function getIssues(ownerRepo, limit = 10) {
  const issues = await fetchJson(`https://api.github.com/repos/${ownerRepo}/issues?state=all&per_page=${limit}`);
  return (issues || []).map(issue => ({
    number: issue.number, title: issue.title, state: issue.state,
    is_pr: Boolean(issue.pull_request), comments: issue.comments,
    created_at: issue.created_at, closed_at: issue.closed_at,
    labels: (issue.labels || []).map(l => (typeof l === 'string' ? l : l.name)),
    html_url: issue.html_url,
  }));
}

async function getAdvisories(query, limit = 5, ecosystem = null) {
  let ep = `https://api.github.com/advisories?affects=${encodeURIComponent(query)}&per_page=${limit}`;
  if (ecosystem) ep += `&ecosystem=${encodeURIComponent(ecosystem.toLowerCase())}`;
  const data = await fetchJson(ep);
  return (data || []).map(adv => ({
    ghsa_id: adv.ghsa_id, cve_id: adv.cve_id, summary: adv.summary,
    severity: adv.severity, published_at: adv.published_at,
    vulnerabilities: adv.vulnerabilities?.map(v => ({
      package: v.package?.name, ecosystem: v.package?.ecosystem,
      vulnerable_versions: v.vulnerable_version_range, patched_versions: v.first_patched_version,
    })) || [],
  }));
}

async function resolveRef(ownerRepo, ref) {
  let target = ref;
  if (!target) {
    try { target = (await fetchJson(`https://api.github.com/repos/${ownerRepo}/releases/latest`)).tag_name; }
    catch { target = (await fetchJson(`https://api.github.com/repos/${ownerRepo}/tags?per_page=1`))?.[0]?.name || 'HEAD'; }
  }
  const c = await fetchJson(`https://api.github.com/repos/${ownerRepo}/commits/${encodeURIComponent(target)}`);
  return { repo: ownerRepo, ref: target, sha: c.sha, date: c.commit?.committer?.date, message: (c.commit?.message || '').split('\n')[0] };
}

async function fetchRaw(ownerRepo, filePath, branch) {
  if (branch) return fetchText(`https://raw.githubusercontent.com/${ownerRepo}/${branch}/${filePath}`);
  try {
    return await fetchText(`https://raw.githubusercontent.com/${ownerRepo}/main/${filePath}`);
  } catch {
    return await fetchText(`https://raw.githubusercontent.com/${ownerRepo}/master/${filePath}`);
  }
}

module.exports = {
  isAuthenticated, checkRateLimit, searchRepositories, searchCode, inspectRepo, getIssues, getAdvisories, resolveRef, fetchRaw,
};
