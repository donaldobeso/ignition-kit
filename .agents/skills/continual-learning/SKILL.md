---
name: continual-learning
description: Captures durable user preferences, recurring corrections, and stable workspace facts into AGENTS.md learned sections while pruning stale rules, skills, or radar entries. Use after finishing a milestone or project, when asked to run a retrospective, or when maintaining repo memory.
---

# Continual Learning

Keeps `AGENTS.md` sharp and high-signal over time without bloating always-on context. Merges durable lessons in place, caps learned sections at 12 bullets each, and prunes obsolete notes and unused references.

## When to Use This Skill
- Concluding a major milestone, project, or debugging session with durable takeaways.
- Running a periodic retrospective to promote recurring user corrections into `AGENTS.md`.
- Pruning stale rules, redundant skills, or outdated `radar/` links.

---

## Workflow

Complete steps in order. Never rewrite unrelated sections of `AGENTS.md`.

- [ ] **Step 1: Read Existing `AGENTS.md` (and `radar/` If Relevant)** — Inspect current `## Learned User Preferences` and `## Learned Workspace Facts` before proposing changes.  
  *Completion Criterion:* Current contents read in full.
- [ ] **Step 2: Mine Durable Signals Only** — Review recent mistakes, user corrections, resolved root causes, and stable repo invariants (verify commands, gotchas, architecture constraints). Discard one-off instructions and transient details.  
  *Completion Criterion:* Candidate list contains only reusable items that would prevent repeat errors in future sessions.
- [ ] **Step 3: Merge In-Place & Enforce Caps** — Update matching bullets in place, add only net-new bullets, deduplicate semantically similar lines, and cap each section at **12 plain bullets**.  
  *Completion Criterion:* Both sections remain `<= 12` concise plain bullets with zero metadata tags or essays.
- [ ] **Step 4: Prune & Curate (Subtraction Bias)** — Delete obsolete rules, stale skill notes, or dead `radar/` links; optionally propose 1–2 battle-tested tools proven during the project for `radar/`.  
  *Completion Criterion:* Any pruned or newly added `radar/` entry includes `What it does / Use when / Watch out for` and `Verified: YYYY-MM`.
- [ ] **Step 5: Privacy & No-Op Gate** — Confirm zero secrets, tokens, personal local file paths, or private project names were introduced.  
  *Completion Criterion:* If nothing high-signal changed, leave `AGENTS.md` untouched and reply exactly `No high-signal memory updates.`

---

## Instructions

### 1. What Belongs in `AGENTS.md` Learned Sections

| Keep (Durable & Reusable) | Reject (Noise or Risk) |
| :--- | :--- |
| Recurring user preference or style correction | One-off formatting request for a single reply |
| Verified repo build, test, or lint quirk | Temporary branch name or task status |
| Root cause of a repeat environment/CI pitfall | Verbose post-mortem narrative or rationale essay |
| Naming or boundary invariant not obvious from code | Confidence labels, timestamps, or evidence tags |
| Stable tool/script constraint | Secrets, API keys, emails, personal paths, private project names |

### 2. Bullet Formatting Contract

Write plain, direct, single-line bullets only—under these exact two headings:

```markdown
## Learned User Preferences
- Explain unfamiliar acronyms and real-world risks in plain English during chat replies.

## Learned Workspace Facts
- `scripts/audit.js` treats line-budget overages as advisory `WARN` and never fails CI for length alone.
```

- **Cap:** Maximum **12 bullets per section**. When a section hits 12 and a stronger lesson arrives, merge two related bullets or delete the least valuable one.
- **No metadata bloat:** Do not add `[confidence: high]`, dates, session IDs, or multi-paragraph explanations inside learned sections.
- **Structural promotion:** When a recurring mistake is enforceable by code, a linter rule, a type check, or an audit check, prefer encoding it in tooling instead of adding another prose bullet.

### 3. Curating `radar/` After Shipping

- Add at most **1–2 tools** you genuinely used and would reach for again on the next project.
- Delete or flag any entry whose `Verified: YYYY-MM` stamp is stale and no longer useful, or whose link fails `node scripts/radar.js --check-links`.
- Keep `radar/` strictly on-demand inside the central `ignition-kit` hub (never copy it into project `AGENTS.md` or always-on context).

### 4. No-Op Rule

If a retrospective turns up no net-new durable lessons and nothing stale to prune, leave all files untouched and output:

```text
No high-signal memory updates.
```

---

## Resources
- Root learned memory sections and privacy baseline: `AGENTS.md`
