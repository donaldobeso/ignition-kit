#!/usr/bin/env node
/**
 * Zero-Dependency Day-0 Project Bootstrapper
 * Usage:
 *   node scripts/init-project.js <target-dir> [--profile core,frontend,...] [--name "Project Name"] [--dry-run] [--force]
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repoRoot = path.resolve(__dirname, '..');
const profilesPath = path.join(repoRoot, 'profiles.json');
const templatesRoot = path.join(repoRoot, 'templates', 'base');
const auditScript = path.join(repoRoot, 'scripts', 'audit.js');

const usage = `
Usage:
  node scripts/init-project.js <target-dir> [options]

Options:
  --profile <list>   Comma-separated profiles (default: core; core is always included)
  --name <title>     Project display name (default: folder basename)
  --dry-run          Preview operations without creating or editing files
  --force            Overwrite existing files at destination
  --help, -h         Show this help message
`.trim();

function parseArgs(argv) {
  const opts = { target: null, profiles: [], name: null, dryRun: false, force: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '--profile' || arg.startsWith('--profile=')) {
      const raw = arg.includes('=') ? arg.slice('--profile='.length) : argv[++i];
      if (!raw) throw new Error('Missing value for --profile');
      opts.profiles.push(...raw.split(',').map((s) => s.trim()).filter(Boolean));
    } else if (arg === '--name' || arg.startsWith('--name=')) {
      const raw = arg.includes('=') ? arg.slice('--name='.length) : argv[++i];
      if (!raw) throw new Error('Missing value for --name');
      opts.name = raw;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown flag: ${arg}`);
    } else if (!opts.target) {
      opts.target = arg;
    } else {
      throw new Error(`Unexpected extra argument: ${arg}`);
    }
  }
  return opts;
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkFiles(full) : [full];
  });
}

function resolveProfiles(requested) {
  const config = JSON.parse(fs.readFileSync(profilesPath, 'utf8'));
  const valid = Object.keys(config.profiles || {});
  const bad = requested.filter((p) => !valid.includes(p));
  if (bad.length > 0) {
    throw new Error(`Unknown profile(s): ${bad.join(', ')}. Valid profiles: ${valid.join(', ')}`);
  }
  const resolved = [...new Set([...(config.default || ['core']), ...requested])];
  const skills = [...new Set(resolved.flatMap((p) => config.profiles[p].skills || []))];
  return { resolved, skills };
}

function renderTemplate(content, vars) {
  return content
    .replaceAll('{{PROJECT_NAME}}', vars.projectName)
    .replaceAll('{{DATE}}', vars.date)
    .replaceAll('{{PROFILES}}', vars.profiles);
}

function planWrite(srcFile, dstFile, vars, dryRun, force, stats) {
  const exists = fs.existsSync(dstFile);
  const relDst = path.relative(vars.targetDir, dstFile).split(path.sep).join('/');
  const isTmpl = srcFile.endsWith('.tmpl');

  if (exists && !force) {
    stats.skipped++;
    console.log(`[${dryRun ? 'DRY-RUN ' : ''}SKIP] ${relDst}`);
    return;
  }

  const label = exists ? 'OVERWRITE' : 'CREATE';
  if (exists) stats.overwritten++;
  else stats.created++;
  console.log(`[${dryRun ? 'DRY-RUN ' : ''}${label}] ${relDst}`);

  if (dryRun) return;
  fs.mkdirSync(path.dirname(dstFile), { recursive: true });
  if (isTmpl) {
    const rendered = renderTemplate(fs.readFileSync(srcFile, 'utf8'), vars);
    fs.writeFileSync(dstFile, rendered, 'utf8');
  } else {
    fs.copyFileSync(srcFile, dstFile);
  }
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}\n\n${usage}`);
    process.exit(1);
  }
  if (opts.help) {
    console.log(usage);
    process.exit(0);
  }
  if (!opts.target) {
    console.error(`Error: <target-dir> is required.\n\n${usage}`);
    process.exit(1);
  }

  const targetDir = path.resolve(opts.target);
  if (targetDir === repoRoot) {
    console.error('Error: Refusing to bootstrap ignition-kit onto itself.');
    process.exit(1);
  }

  let resolvedProfiles;
  let skills;
  try {
    ({ resolved: resolvedProfiles, skills } = resolveProfiles(opts.profiles));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  const vars = {
    targetDir,
    projectName: opts.name || path.basename(targetDir),
    date: new Date().toISOString().slice(0, 10),
    profiles: resolvedProfiles.join(', '),
  };
  const stats = { created: 0, overwritten: 0, skipped: 0 };

  for (const src of walkFiles(templatesRoot)) {
    let relPath = path.relative(templatesRoot, src);
    if (path.basename(relPath) === '.gitignore.base') {
      relPath = path.join(path.dirname(relPath), '.gitignore');
    } else if (relPath.endsWith('.tmpl')) {
      relPath = relPath.slice(0, -'.tmpl'.length);
    }
    planWrite(src, path.join(targetDir, relPath), vars, opts.dryRun, opts.force, stats);
  }

  const rulesKeep = path.join(repoRoot, '.agents', 'rules', '.gitkeep');
  if (fs.existsSync(rulesKeep)) {
    planWrite(rulesKeep, path.join(targetDir, '.agents', 'rules', '.gitkeep'), vars, opts.dryRun, opts.force, stats);
  }

  for (const skill of skills) {
    const skillDir = path.join(repoRoot, '.agents', 'skills', skill);
    if (!fs.existsSync(skillDir)) {
      console.error(`Error: Skill "${skill}" missing at ${skillDir}`);
      process.exit(1);
    }
    for (const src of walkFiles(skillDir)) {
      const relSkill = path.relative(skillDir, src);
      planWrite(src, path.join(targetDir, '.agents', 'skills', skill, relSkill), vars, opts.dryRun, opts.force, stats);
    }
  }

  console.log(`\nSummary: ${vars.projectName} -> ${targetDir}`);
  console.log(`Profiles: ${vars.profiles} (${skills.length} skills) | Created: ${stats.created}, Overwritten: ${stats.overwritten}, Skipped: ${stats.skipped}`);

  if (opts.dryRun) {
    console.log('Dry run complete; zero files written.');
    process.exit(0);
  }

  console.log('\nRunning localized audit on generated .agents/ ...');
  const audit = spawnSync(process.execPath, [auditScript, path.join(targetDir, '.agents'), '--localized'], { stdio: 'inherit' });
  process.exit(audit.status ?? 1);
}

main();
