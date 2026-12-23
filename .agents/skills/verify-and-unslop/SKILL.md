---
name: verify-and-unslop
description: Verifies deliverables with fresh artifact-level evidence (Prove It Works) using the Universal 4-Stage Pipeline plus optional project-specific checks, live UI inspection, and an unslop/deslop subtraction pass. Use before committing, opening a PR, claiming a fix works, or declaring a milestone complete.
---

# Verify and Unslop

Verification proves or disproves a measurable claim directly on the real artifact; it is never a recap or "it compiles." Pairs falsifiable verification with a ruthless code and prose subtraction pass (`deslop` + `unslop`) before calling work done.

## When to Use This Skill
- Before committing, opening a PR, or reporting a task complete.
- Proving a bug fix, UI change, CLI tool, API endpoint, or performance claim actually works.
- Stripping AI-generated code and prose slop from a branch diff.

---

## Workflow

Complete steps in order. Never skip directly to `VERIFIED` from a proxy or cached output.

- [ ] **Step 1: State Falsifiable Claims** — Convert vague goals ("it works", "looks good") into measurable claims specifying condition, surface/command, and expected result.  
  *Completion Criterion:* Each claim can be directly disproved by one concrete check.
- [ ] **Step 2: Run Universal 4-Stage Verification Pipeline** — Execute every applicable stage for the current change (details below).  
  *Completion Criterion:* Fresh command outputs captured from the current working tree; skipped stages explicitly named with reason.
- [ ] **Step 3: Run Project-Specific Verification Slot (If Configured)** — Check the repo's `AGENTS.md` and CI workflows for domain-specific gates (live DB/RLS assertions, hook/component audits, role-scoped E2E suites, perf budgets) and run them.  
  *Completion Criterion:* All configured project-specific gates pass, or marked `N/A — none configured`.
- [ ] **Step 4: Build the Lever (When Non-Trivial)** — When a check is repeatable or error-prone by hand, write the smallest deterministic script that proves the condition instead of relying on a one-time manual look.  
  *Completion Criterion:* Deterministic check committed only when auditable value outlives the session (otherwise run cleanly from scratch and discard temp artifacts).
- [ ] **Step 5: Subtraction & `unslop` / `deslop` Pass** — Read [unslop-checklist.md](references/unslop-checklist.md) and inspect the branch diff (`git diff main...HEAD` or `git diff`) to remove dead code, abnormal defensive wrappers, redundant comments, speculative abstractions, and AI prose tells.  
  *Completion Criterion:* Unnecessary code/prose deleted without changing intended behavior; earlier affected stages rerun if any file changed.
- [ ] **Step 6: Return Crisp Verdict** — Issue exactly one verdict per claim (`VERIFIED`, `NOT VERIFIED`, or `INCONCLUSIVE`) backed by raw evidence.  
  *Completion Criterion:* Verdict, exact commands run, and observed pass/fail outputs reported plainly.

---

## Instructions

### 1. Universal 4-Stage Verification Pipeline

Run applicable stages in order (fail fast on cheap stages before running expensive ones):

| Stage | What It Checks | Examples |
| :--- | :--- | :--- |
| **Stage 1 — Static Analysis** | Syntax, types, lint rules, formatting | `tsc --noEmit`, `eslint`, `ruff`, `go vet`, `node --check` |
| **Stage 2 — Automated Tests** | Fast, deterministic behavior checks | Unit & integration suites (`vitest`, `pytest`, `go test`, `cargo test`) |
| **Stage 3 — Build & Security** | Production build, secrets, CVEs | Build command, `gitleaks`, dependency/container scan (`osv`, `trivy`) |
| **Stage 4 — Live Behavioral Proof** | Real artifact behavior end-to-end | API/CLI smoke test, or desktop + mobile browser check for UI |

**Live UI Check Requirements (Stage 4 for Web/UI Changes):**
- Inspect both **desktop** and **mobile** viewports (e.g., `1440px` and `375px`).
- Check horizontal overflow, typography/wrapping, spacing alignment, and contrast.
- Exercise primary interactive states (hover, active, disabled, error/empty/loading states).
- Verify keyboard navigation and visible `:focus-visible` outlines.
- Check browser console and network tab for unexpected errors or failed asset loads.
- Verify `prefers-reduced-motion` disables non-essential motion when animations exist.

### 2. Project-Specific Verification Slot (Optional)

Projects configure their own domain-specific checks inside `AGENTS.md` and CI—keep them out of universal templates so unrelated stacks stay lean. Common slots:
- **Database & Auth:** Live schema/migration dry-runs, row-level security (RLS) isolation assertions, seed repeatability.
- **Role-Scoped E2E:** Playwright/browser journeys covering every changed user role or permission boundary.
- **Components & Hooks:** Custom hook/state checks, hydration checks, accessibility audits (Axe/Lighthouse).
- **Budgets:** Bundle size, Core Web Vitals, latency/memory baseline vs. treatment comparison.

When comparing performance or a bug fix before/after, capture **baseline** (parent commit or broken state) and **treatment** (current change) with the same command, data, and environment.

### 3. Build the Lever (Smallest Rerunnable Check)

- Prefer a small, deterministic script (assertions, diff check, smoke command) over manual eyeballs whenever the task isn't trivial.
- Test the tool on the first case by hand, then rerun it to confirm idempotency (safe to rerun with the same outcome).
- Keep the tool small and focused—never build a framework when a 20–50 line script proves the job.

### 4. Verdict Contract

Return exactly one verdict per claim:

- **`VERIFIED`** — Fresh evidence directly from the current state confirms the claim meets its threshold.
- **`NOT VERIFIED`** — Fresh evidence disproves the claim or a required check failed.
- **`INCONCLUSIVE`** — Environment limits, missing permissions, flaky external service, or unmeasured gap prevented proof. Name the exact gap plainly—never round `INCONCLUSIVE` up to `VERIFIED`.

---

## Resources
- Code `deslop`, subtraction & prose `unslop` rules: [unslop-checklist.md](references/unslop-checklist.md)
- Root verification invariants: `AGENTS.md`
