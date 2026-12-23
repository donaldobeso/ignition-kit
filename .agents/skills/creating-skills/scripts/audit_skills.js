#!/usr/bin/env node
/**
 * Zero-Dependency Agent Skill Ecosystem Audit & Optional Global Sync CLI
 * Usage:
 *   node audit_skills.js [dir]                # Standalone workspace audit (default)
 *   node audit_skills.js [dir] --localized    # Alias for standalone mode
 *   node audit_skills.js [dir] --check-global # Audit + read-only two-way SHA-256 parity
 *   node audit_skills.js [dir] --sync         # Copy skills/rules to global config + verify parity
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const args = process.argv.slice(2);
const doSync = args.includes('--sync');
const checkGlobal = doSync || args.includes('--check-global');
const customTarget = args.find((a) => !a.startsWith('--'));

let wsRoot = customTarget ? path.resolve(customTarget) : null;
if (wsRoot && path.basename(wsRoot) === 'skills') {
  wsRoot = path.dirname(wsRoot);
}
if (!wsRoot) {
  if (fs.existsSync(path.join(process.cwd(), '.agents'))) {
    wsRoot = path.join(process.cwd(), '.agents');
  } else if (fs.existsSync(path.join(process.cwd(), '.agent'))) {
    wsRoot = path.join(process.cwd(), '.agent');
  } else {
    wsRoot = path.resolve(__dirname, '../../../');
  }
}
const glRoot = process.env.AGY_GLOBAL_CONFIG || path.join(os.homedir(), '.gemini', 'config');

const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const walk = (d) => !fs.existsSync(d) ? [] : fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const full = path.join(d, e.name);
  if (e.isDirectory()) return walk(full);
  return e.name === '.gitkeep' ? [] : [full];
});
const rel = (root, p) => path.relative(root, p).split(path.sep).join('/');
const countLines = (p) => {
  const txt = fs.readFileSync(p, 'utf8');
  return txt.split(/\r?\n/).length - (txt.endsWith('\n') ? 1 : 0);
};

if (doSync) {
  let syncedCount = 0;
  for (const sub of ['skills', 'rules']) {
    const srcSub = path.join(wsRoot, sub);
    const dstSub = path.join(glRoot, sub);
    if (!fs.existsSync(srcSub)) continue;
    for (const file of walk(srcSub)) {
      const targetFile = path.join(dstSub, path.relative(srcSub, file));
      fs.mkdirSync(path.dirname(targetFile), { recursive: true });
      fs.copyFileSync(file, targetFile);
      syncedCount++;
    }
  }
  console.log(`[SYNC] Deployed ${syncedCount} files from workspace to global config (${glRoot})\n`);
}

const findings = [];
const warnings = [];
const flag = (sev, where, msg) => findings.push({ sev, where, msg });
const warn = (where, msg) => warnings.push({ sev: 'WARN', where, msg });

// 1. Optional Two-Way SHA-256 Global Parity (--sync or --check-global)
const parity = {};
if (checkGlobal) {
  for (const sub of ['skills', 'rules']) {
    const wDir = path.join(wsRoot, sub);
    const gDir = path.join(glRoot, sub);
    const wFiles = walk(wDir).map((p) => rel(wDir, p));
    const gFiles = walk(gDir).map((p) => rel(gDir, p));
    let matched = 0;

    for (const f of wFiles) {
      if (!gFiles.includes(f)) flag('HIGH', `${sub}/${f}`, 'Missing in global config');
      else if (sha256(path.join(wDir, f)) !== sha256(path.join(gDir, f))) flag('HIGH', `${sub}/${f}`, 'SHA-256 mismatch');
      else matched++;
    }
    for (const f of gFiles) {
      if (!wFiles.includes(f)) flag('HIGH', `${sub}/${f}`, 'Extra file in global config only');
    }
    parity[sub] = { workspace: wFiles.length, global: gFiles.length, matched };
  }
} else {
  parity.mode = 'standalone';
}

// 2. Per-Skill Structural, Frontmatter, Workflow Link, Syntax & Advisory Budget Checks
const skillsDir = path.join(wsRoot, 'skills');
const skillDirs = fs.existsSync(skillsDir)
  ? fs.readdirSync(skillsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
  : [];

for (const s of skillDirs) {
  const dir = path.join(skillsDir, s);
  const skillMd = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(skillMd)) { flag('HIGH', s, 'Missing SKILL.md'); continue; }

  const txt = fs.readFileSync(skillMd, 'utf8');
  const fm = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) {
    flag('HIGH', s, 'Missing YAML frontmatter in SKILL.md');
  } else {
    const name = (fm[1].match(/^name:\s*(.+)$/m) || [])[1]?.trim();
    const desc = (fm[1].match(/^description:\s*(.+)$/m) || [])[1]?.trim() || '';
    if (name !== s) flag('HIGH', s, `Frontmatter name "${name}" !== folder "${s}"`);
    if (!desc || desc.length > 1024) flag('MED', s, `Invalid description length (${desc.length})`);
  }

  const refDir = path.join(dir, 'references');
  if (fs.existsSync(refDir)) {
    const wfBlock = (txt.match(/## Workflow[\s\S]*?(?=\r?\n## |\r?\n---\r?\n|$)/) || [''])[0];
    for (const rf of fs.readdirSync(refDir)) {
      if (rf.endsWith('.md') && !wfBlock.includes(rf)) {
        flag('MED', `${s}/SKILL.md`, `Reference "references/${rf}" is not wired into ## Workflow steps`);
      }
    }
  }

  for (const f of walk(dir)) {
    const r = rel(dir, f);
    const n = countLines(f);
    if (r === 'SKILL.md' && n >= 180) warn(`${s}/${r}`, `Advisory guide: ${n} lines (target < 180)`);
    if (r.startsWith('scripts/') && n > 200) warn(`${s}/${r}`, `Advisory guide: ${n} lines (target ~150-200)`);
    if (r.startsWith('references/') && n > 250) warn(`${s}/${r}`, `Advisory guide: ${n} lines (target ~150-250)`);

    if (r.endsWith('.js')) {
      const check = spawnSync(process.execPath, ['--check', f]);
      if (check.status !== 0) flag('HIGH', `${s}/${r}`, `Syntax error: ${check.stderr.toString().trim()}`);
    }

    if (r.endsWith('.md')) {
      const stripped = fs.readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\r\n]+`/g, '');
      for (const m of stripped.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
        const target = decodeURIComponent(m[1]);
        if (/^(https?:|#|mailto:|conversation:)/.test(target)) continue;
        if (target.startsWith('file:///')) { flag('MED', `${s}/${r}`, `Non-portable file:/// link: ${target}`); continue; }
        const resolved = path.resolve(path.dirname(f), target.split('#')[0]);
        if (!fs.existsSync(resolved)) flag('HIGH', `${s}/${r}`, `Broken relative link: ${target}`);
      }
    }
  }
}

// 3. Optional profiles.json Consistency Check (when present beside .agents/)
const profilesPath = path.join(path.dirname(wsRoot), 'profiles.json');
let profilesChecked = false;
if (fs.existsSync(profilesPath)) {
  profilesChecked = true;
  try {
    const data = JSON.parse(fs.readFileSync(profilesPath, 'utf8'));
    const mapped = new Set();
    for (const [profileName, cfg] of Object.entries(data.profiles || {})) {
      for (const skill of cfg.skills || []) {
        mapped.add(skill);
        if (!skillDirs.includes(skill)) flag('HIGH', `profiles.json:${profileName}`, `Skill "${skill}" missing on disk`);
      }
    }
    for (const s of skillDirs) {
      if (!mapped.has(s)) flag('MED', `profiles.json`, `Skill "${s}" is not mapped in any profile`);
    }
  } catch (err) {
    flag('HIGH', 'profiles.json', `Invalid JSON: ${err.message}`);
  }
}

console.log(JSON.stringify({
  status: findings.length === 0 ? 'PASS' : 'FAIL',
  skills_audited: skillDirs.length,
  profiles_checked: profilesChecked,
  parity,
  findings_count: findings.length,
  warnings_count: warnings.length,
  findings,
  warnings,
}, null, 2));
process.exit(findings.length === 0 ? 0 : 1);
