# ignition-kit

Cross-harness AI engineering kit for starting new software projects in under a minute without rewriting rules, workflows, or repository templates from scratch.

This file is the **human front door**. AI agents read [`AGENTS.md`](AGENTS.md) as their operational contract.

## Three-Layer Layout

1. **Active Kit (`AGENTS.md`, `.agents/skills/`, `templates/base/`, `profiles.json`):** Rules, 19 modular skills, and stack-agnostic Day-0 templates copied into new repositories via `scripts/init-project.js`.
2. **Local Radar (`radar/` + `scripts/radar.js`):** On-demand index of tools, APIs, motion libraries, hosting platforms, and a 6-combo tech-stack picker. Stays inside `ignition-kit` (never copied into target projects or loaded as always-on AI context).
3. **Applied Learning (`brainstorming-ideas`, `radar/learning-and-maps.md`, `continual-learning`):** Learn tools through real builds instead of studying roadmaps up front, then record durable lessons back into `AGENTS.md`.

## Requirements

- **Node.js `>= 18`** (zero external npm packages; every script uses `node:` built-ins only).
- **Optional:** [`gh` CLI](https://cli.github.com/) signed in via `gh auth login` (or a read-only fine-grained `GITHUB_TOKEN` in `.env`) for 5,000 req/hr GitHub API limits during scouting and local radar repo checks.

## 60-Second Quickstart

Bootstrap a new project with only the skill profiles it needs (`core` is always included):

```bash
# Preview changes without writing files
node scripts/init-project.js ../my-app --profile core,frontend,security --name "My App" --dry-run

# Create project scaffold + copy selected skills + run localized audit
node scripts/init-project.js ../my-app --profile core,frontend,security --name "My App"

# Re-running is safe (skips existing files unless --force is passed)
node scripts/init-project.js ../my-app --profile core,frontend,security --name "My App"
```

What gets copied into `../my-app`:
- Rendered `AGENTS.md` (Universal 4-Stage Verification Pipeline + optional Project-Specific Verification Slot) and `README.md`
- `.editorconfig`, `.gitignore`, `.env.example`, `.github/PULL_REQUEST_TEMPLATE.md`, and `.github/workflows/secret-scan.yml` (SHA-pinned Gitleaks)
- `docs/specs/000-template.md`, `docs/plans/000-template.md`, `docs/adr/000-template.md`, and `docs/roadmap.md`
- `.agents/rules/.gitkeep` (for project-local rules) and `.agents/skills/` filtered to the requested profiles (`radar/` is intentionally excluded)

## Profiles & 19 Skills

Defined in [`profiles.json`](profiles.json):

| Profile | Skills | Purpose |
| :--- | :--- | :--- |
| `core` *(default)* | `brainstorming-ideas`, `writing-plans`, `writing-clean-code`, `root-cause-debug`, `authoring-tests`, `verify-and-unslop`, `review-pr`, `continual-learning` | Greenfield kickoff, vertical-slice planning, clean code, root-cause debugging, tests, 4-stage verification + `unslop`, on-demand PR review, and `AGENTS.md` memory curation |
| `frontend` | `designing-interfaces` | Design tokens, compound primitives, 4 view states, accessibility, and motion |
| `backend` | `planning-projects`, `designing-apis`, `designing-databases`, `error-handling-patterns` | C4 architecture & ADRs, REST/OpenAPI/gRPC contracts, schema/migration safety, and resilient error handling |
| `security` | `securing-applications` | OWASP Top 10, OIDC/auth, Argon2id/`scrypt`/`bcrypt`, security headers, and rate limits |
| `ops` | `containerizing-applications`, `instrumenting-observability` | Hardened multi-stage Dockerfiles, CI/CD, NDJSON logs, metrics, W3C traces, and health probes |
| `recon` | `scouting-repositories`, `scraping-web` | Zero-clone GitHub repository scouting and SSRF-hardened documentation extraction |
| `meta` | `creating-skills` | Skill authoring spec and the canonical `audit_skills.js` auditor |

## Repository Structure

```text
ignition-kit/
├── AGENTS.md                  # Universal AI engineering contract and learned memory
├── README.md                  # Human overview and quickstart (this file)
├── LICENSE                    # MIT license
├── profiles.json              # Single source of truth mapping 7 profiles -> 19 skills
├── .editorconfig              # Shared formatting defaults
├── .gitattributes             # LF line endings across OSes
├── .gitignore                 # Ignores .env*, logs, and OS junk
├── .env.example               # Optional GITHUB_TOKEN template for local scouting
├── .github/
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
│       ├── audit.yml          # 3-OS CI: syntax, audit, radar index, bootstrap & parity tests
│       ├── radar-health.yml   # Monthly Smart Monitoring (single upserted GitHub Issue)
│       └── secret-scan.yml    # SHA-pinned Gitleaks secret scan
├── .agents/
│   ├── rules/.gitkeep         # Reserved for project-local rules only
│   └── skills/                # 19 modular skills (3-tier reference ladder)
├── scripts/
│   ├── audit.js               # Wrapper for creating-skills/scripts/audit_skills.js
│   ├── init-project.js        # Zero-dependency Day-0 project bootstrapper
│   └── radar.js               # Local radar search, health/repo/freshness checks & JSON report
├── templates/base/            # Stack-agnostic Day-0 scaffold copied into new projects
└── radar/                     # On-demand human reference hub (never copied into target repos)
    ├── README.md
    ├── apis-and-ideas.md
    ├── backend-and-security.md
    ├── cloud-and-devops.md
    ├── learning-and-maps.md
    ├── motion-and-inspiration.md
    ├── tech-stacks.md
    └── web-and-ui.md
```

## Local Radar & Smart Monitoring

Search your single local `radar/` hub from anywhere:

```bash
node scripts/radar.js --list
node scripts/radar.js flutter
node scripts/radar.js auth --category backend-and-security
node scripts/radar.js --check-links
node scripts/radar.js --check-links --report-json /tmp/radar-report.json
```

Categories:
- [`radar/apis-and-ideas.md`](radar/apis-and-ideas.md) — Public APIs, mock backends, and OpenAPI tools
- [`radar/web-and-ui.md`](radar/web-and-ui.md) — Web docs, Playwright, Tailwind CSS, shadcn/ui, icons, color, and accessibility
- [`radar/motion-and-inspiration.md`](radar/motion-and-inspiration.md) — Motion, GSAP, Lenis, Rive, 3D, animated UI kits, and design galleries
- [`radar/backend-and-security.md`](radar/backend-and-security.md) — OWASP checklists, CVE lookup, Gitleaks, Trivy, API clients, and testing
- [`radar/cloud-and-devops.md`](radar/cloud-and-devops.md) — Hosting, databases, containers, CI/CD, and OpenTelemetry
- [`radar/learning-and-maps.md`](radar/learning-and-maps.md) — Git rescue, commit/changelog specs, C4 diagrams, ADRs, and `roadmap.sh`
- [`radar/tech-stacks.md`](radar/tech-stacks.md) — 6-combo Stack Picker, 14 core official docs, and 4 living industry radar hubs

**Monthly Smart Monitoring ([`.github/workflows/radar-health.yml`](.github/workflows/radar-health.yml)):**
- Runs on the 1st of every month (`04:00 UTC`) and on manual dispatch using GitHub's temporary `GITHUB_TOKEN`.
- Checks every HTTPS URL, upstream `- **Repo:** owner/repo` health (`404`, `archived`, or `>18` months without a push), and `Verified: YYYY-MM` age (`>6` months).
- Opens or updates one reusable GitHub Issue (`[Radar Health] Monthly Link & Staleness Report`, label `radar-health`) only on actionable drift, ignoring known bot-blocked `403`/`429` sites (such as `land-book.com`) so they stay in the Actions summary without spamming alerts.
- Closes the issue automatically when drift clears and never auto-edits `radar/*.md`.

## Verification, Global Sync & Scouting Auth

```bash
# Audit all 19 skills, relative links, JS syntax, and profiles.json coverage
# Line-count budgets (~150-200 code, ~150-250 docs) are advisory WARN only
node scripts/audit.js

# Optional two-way SHA-256 parity with ~/.gemini/config (or $AGY_GLOBAL_CONFIG)
node scripts/audit.js --check-global
node scripts/audit.js --sync

# Check GitHub API quota & auth layer (L1 / L2 / L3) for scouting-repositories
node .agents/skills/scouting-repositories/scripts/github_scout.js doctor
```

Every bootstrapped project uses a 2-layer verification model defined in `templates/base/AGENTS.md.tmpl`:
1. **Universal 4-Stage Pipeline:** Static Analysis, Automated Tests, Build & Security, and Live Behavioral Proof (API/CLI smoke test or desktop + mobile UI check).
2. **Project-Specific Slot (optional):** Add repo-specific checks (live DB/RLS assertions, role-scoped Playwright E2E suites, performance budgets) per project instead of baking them into universal templates.

**GitHub API auth for local scouting (`github_scout.js` and `radar.js`):**
- If `GITHUB_TOKEN` or `GH_TOKEN` is set in the environment or a git-ignored `.env` file, scripts use it directly.
- Otherwise, if the `gh` CLI is signed in (`gh auth login`), both scripts call `gh api` automatically for 5,000 req/hr quota without copying or storing tokens in `.env`.
- On an unauthenticated machine, create a fine-grained Personal Access Token with **Public repositories (read-only)** and no extra permissions, then copy `.env.example` to `.env`.

## Credits

- Evolved from the author's original `Skills-Master` repository.
- Methodology workflows distilled and adapted from MIT-licensed [`cursor/plugins`](https://github.com/cursor/plugins) (`pstack`, `dyl-stack`, `cursor-team-kit`, and `continual-learning`), preserving terms such as `unslop`, `The Algorithm`, `Attack the Premise`, `Fix Root Causes`, and `Prove It Works`.

## License

[MIT](LICENSE)
