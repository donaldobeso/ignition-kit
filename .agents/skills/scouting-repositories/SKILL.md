---
name: scouting-repositories
description: Discovers, audits, and evaluates GitHub repositories against strict technical constraints, security hygiene, and licensing. Use when the user wants to find open-source repositories, evaluate whether a library or tool is worth adopting, compare candidate repos, or extract reusable patterns without cloning.
---

# Scouting Repositories

Audits and evaluates GitHub repositories with zero local disk clutter. Filters out over-hyped wrappers, detects security/license risks, runs deep code search, and delivers actionable engineering verdicts.

## When to use this skill
- Searching for open-source libraries or tools for a specific technical objective.
- Searching for exact implementation syntax, algorithms, or function patterns across GitHub (`code`).
- Auditing community sentiment, maintainer activity, open bugs, and breaking changes (`issues`).
- Checking security vulnerabilities and CVEs against candidate packages (`advisories`).
- Resolving release tags to immutable commit SHAs for CI/CD action pinning (`ref`).
- Evaluating repository production readiness and extracting patterns without cloning.

---

## 3-Layer Degradation Ladder

The reconnaissance engine operates across three resilient tiers:

1. **Layer 1 (Authenticated):** Full 5,000 req/hr quota (via `GITHUB_TOKEN`/`GH_TOKEN`/`.env` or a signed-in `gh` CLI). Deep code search (`code`), issue audits (`issues`), CVE security audits (`advisories`), and repo search/inspect.
2. **Layer 2 (Unauthenticated):** 60 req/hr quota. Repo `search`, `inspect`, and unconditional `raw` CDN file fetches. Code search catches 401/403 and yields fallback queries.
3. **Layer 3 (Zero Quota / Offline API):** Auto-delegates to web search fallback and `web_scraper.js` (public GitHub pages).

> [!IMPORTANT]
> **User Notification Protocol:** Each time the skill degrades from L1 to L2 or L3, notify the user immediately:
> - State the transition (e.g., `L1 -> L2`).
> - Summarize what was accomplished so far.
> - Explain current capabilities & limitations.
> - Suggest recovery options (e.g., setting `GITHUB_TOKEN` in environment or workspace `.env`, or signing in via `gh auth login`).

---

## Two-Stage Subagent Scouting Pipeline (Fast Triage -> Deep Audit)

When evaluating `>= 3` candidates and subagent delegation is available, execute reconnaissance in two semantic tiers to maximize breadth without polluting the primary context window:

1. **Stage 1 — Broad Triage & Filtering (Fast / Lightweight Tier):**
   - Dispatch a read-only **Fast / Lightweight Tier** subagent (use the runtime's fast/economical model tier rather than hardcoding model slugs) to run Steps 1–3 (`doctor`, `search`, `inspect`, `issues`, and `raw` on `README.md` / `package.json`) across candidates.
   - Rapidly inspect descriptions, READMEs, recent commit dates, issue hygiene, test presence, and file trees to filter out abandoned, license-incompatible, or wrapper-bloat repositories.
   - Return a structured shortlist of the top 2–3 candidates with exact source paths.
2. **Stage 2 — Deep Architectural & Vulnerability Audit (Deep Reasoning / Primary Tier):**
   - Using the **Deep Reasoning / Primary Tier**, analyze the shortlisted repositories in depth via `code` search, `advisories` CVE checks, and `raw` source file inspection (`src/`, `lib/`, `tests/`).
   - Trace critical code paths, verify architectural decisions and test coverage, investigate edge-case vulnerabilities, and deliver the final CTO Verdict cards.

---

## Workflow

- [ ] **Step 1: Check Environment Health (`doctor`)** — Verify active layer (L1/L2/L3) and remaining quota.
- [ ] **Step 2: Stage 1 Candidate Triage (`search` / `inspect` / `issues`)** — Filter candidates via Fast/Lightweight subagent (or fast pass) down to a verified shortlist.
- [ ] **Step 3: Stage 2 Deep Code & Security Audit (`code` / `advisories` / `raw`)** — Read [evaluation-rubric.md](references/evaluation-rubric.md) to trace core source paths, verify test coverage, and audit GHSA/CVE records and SPDX licensing on shortlisted repos.
- [ ] **Step 4: Deliver CTO Verdict** — Output structured evaluation cards (🟢 ADOPT, 🟡 CHERRY-PICK, 🔴 SKIP).

---

## Instructions

> [!TIP]
> **Script Path Resolution:**
> Resolve `<skill-path>` from the active skill directory in your loaded skills manifest:
> - Workspace: `node ".agents/skills/scouting-repositories/scripts/github_scout.js"`
> - Global (optional): `node "~/.gemini/config/skills/scouting-repositories/scripts/github_scout.js"`

### Step 1: Health & Layer Check
```bash
node "<skill-path>/scripts/github_scout.js" doctor
```

### Step 2: Repository & Code Reconnaissance
- **Repository Search:**
  ```bash
  node "<skill-path>/scripts/github_scout.js" search "<query>" --limit 8
  ```
- **Deep Code Search (L1):**
  ```bash
  node "<skill-path>/scripts/github_scout.js" code "<syntax-or-pattern>" --lang go --limit 5
  ```

### Step 3: Hard Quality & Issue Sentiment Gates
- **Inspect Metadata & File Tree:**
  ```bash
  node "<skill-path>/scripts/github_scout.js" inspect "<owner>/<repo>"
  ```
- **Audit Open/Closed Issues & PRs:**
  ```bash
  node "<skill-path>/scripts/github_scout.js" issues "<owner>/<repo>" --limit 5
  ```

### Step 4: Security & CVE Advisory Audit
```bash
node "<skill-path>/scripts/github_scout.js" advisories "<package-name>" [--ecosystem <npm|go|actions|pip|maven|nuget>] --limit 5
```

### Step 5: Release Tag & Commit SHA Resolution
Resolve release tags, branches, or latest releases to deterministic 40-character commit SHAs (essential for immutable GitHub Actions pinning):
```bash
node "<skill-path>/scripts/github_scout.js" ref "<owner>/<repo>" [tag-or-ref]
```

### Step 6: Substance & Removal Tests
Fetch entrypoints via unmetered public CDN:
```bash
node "<skill-path>/scripts/github_scout.js" raw "<owner>/<repo>" "README.md"
node "<skill-path>/scripts/github_scout.js" raw "<owner>/<repo>" "package.json"
```

### Step 7: Deliver the CTO Verdict
Output the evaluation in this structured format:

```markdown
### Repository: [owner/repo](https://github.com/owner/repo)
**Verdict:** 🟢 ADOPT | 🟡 CHERRY-PICK | 🔴 SKIP

- **Core Functionality:** Plain-English summary of what the project actually does.
- **License & Maintenance:** [License SPDX] | [Last commit date] | [Stars / Forks]
- **Community Health & Bugs:** [Summary of recent issues/PRs from `issues` recon]
- **Vulnerability Status:** [CVE / Advisory findings from `advisories` check]
- **The Substance Check:** Pass/Fail — Summary of core implementation vs marketing claims.
- **Recommendation:**
  - If 🟢 ADOPT: Recommended installation path for the target OS/stack.
  - If 🟡 CHERRY-PICK: Specific files, algorithms, or prompts worth extracting into the local workspace.
  - If 🔴 SKIP: Concrete reason for rejection (e.g., license infection, abandoned logic, security risk).
```

---

## Resources
- Helper CLI: [github_scout.js](scripts/github_scout.js)
- API Client: [github_api.js](scripts/github_api.js)
- Quality Gates & Security Rubric: [evaluation-rubric.md](references/evaluation-rubric.md)
