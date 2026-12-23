# Radar — On-Demand Tool & Resource Index

Curated shortlist of proven websites, open-source repositories, and everyday tools—kept strictly as a **single local human reference hub** inside `ignition-kit`.

## Ground Rules

- **Never always-on AI context:** Do not load `radar/` into `AGENTS.md` or copy it into bootstrapped projects. Read or search it only on demand.
- **Plain-English cards:** Every entry explains *What it does*, *Use when*, and *Watch out for* alongside a `Verified: YYYY-MM` stamp and an optional `Repo: owner/repo` field for upstream GitHub health tracking.
- **Two sections per file (plus Stack Picker in `tech-stacks.md`):**
  1. **Curated Shortlist:** 5–14 battle-tested tools worth reaching for first.
  2. **Self-Updating Discovery Hubs:** Live external directories, surveys, and galleries maintained online 24/7 so you keep discovering new tools without hoarding bookmarks.
- **6-month pruning rule:** Remove or refresh any entry that no longer earns a concrete *Use when* line, fails `node scripts/radar.js --check-links`, or passes 6 months since its `Verified:` date.

## Local Search & Monthly Smart Monitoring

```bash
node scripts/radar.js --list                        # Show categories and entry counts
node scripts/radar.js motion                        # Search all categories (case-insensitive)
node scripts/radar.js auth --category backend-and-security
node scripts/radar.js --check-links                 # Verify live URLs, Repo health & Verified dates
node scripts/radar.js --check-links --report-json /tmp/radar-report.json
```

`.github/workflows/radar-health.yml` runs `node scripts/radar.js --check-links --report-json` on the 1st of every month (`04:00 UTC`) on GitHub's cloud runners. It checks every URL, upstream `Repo:` activity (archived, 404, or `>18` months inactive), and `Verified:` age (`>6` months). It opens or updates one reusable `[Radar Health] Monthly Link & Staleness Report` issue only on actionable drift (ignoring known bot-blocked `403` sites like `land-book.com`), closes it automatically once clear, and never auto-edits `radar/*.md`.

## Categories

- [apis-and-ideas.md](apis-and-ideas.md) — Public APIs, mock backends, and OpenAPI tools
- [web-and-ui.md](web-and-ui.md) — Web docs, Playwright, CSS, icons, color, and accessibility
- [motion-and-inspiration.md](motion-and-inspiration.md) — Motion, scroll, 3D, animated UI kits, and design galleries
- [backend-and-security.md](backend-and-security.md) — Security checklists, CVE lookup, API clients, testing, and dev utilities
- [cloud-and-devops.md](cloud-and-devops.md) — Hosting, databases, containers, CI/CD, and observability
- [learning-and-maps.md](learning-and-maps.md) — Git rescue, commit/changelog specs, architecture diagrams, and skill maps
- [tech-stacks.md](tech-stacks.md) — Stack picker (6 project-type combos), core official docs, and living industry radars
