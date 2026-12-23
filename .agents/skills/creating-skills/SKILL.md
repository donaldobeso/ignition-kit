---
name: creating-skills
description: Generates high-quality, predictable, and modular skill directories following the 3-Tier Reference Ladder, cross-harness discovery, and standalone verification. Use when authoring, upgrading, or auditing agent skills.
---

# Creating Skills

Generates standardized, modular skill directories for agent environments. Enforces anti-rationalization discipline, binary completion criteria, cross-harness portability, and deterministic structural verification.

## When to Use This Skill
- Creating a new agent skill from scratch.
- Refactoring, modularizing, or upgrading an existing skill.
- Auditing skill directories for valid frontmatter, links, JS syntax, and reference wiring.

## Workflow

Every step has an observable, binary completion criterion. Do not advance until the criterion is met.

- [ ] **Step 1: Scout Prior Art** — Run `scouting-repositories` on domain solutions (dispatching a parallel Fast/Lightweight triage pass when evaluating `>= 3` candidates).  
  *Completion Criterion:* At least 2 candidate repositories inspected, evaluated with clickable cards, and reviewed by user.
- [ ] **Step 2: 3-Column Gap Analysis** — Evaluate *Keep from Current*, *Adopt from External*, *Reject as Bloat*.  
  *Completion Criterion:* Written 3-column table approved before authoring.
- [ ] **Step 3: Structure & 3-Tier Ladder** — Define folder hierarchy and reference tiers.  
  *Completion Criterion:* File manifest planned with cohesive modules targeting advisory size guides (`~150–200` lines scripts, `~150–250` lines references, `< 180` lines `SKILL.md`).
- [ ] **Step 4: Draft Frontmatter & Core Instructions** — Write `SKILL.md` with clear kebab-case naming, third-person triggers, and positive directives.  
  *Completion Criterion:* YAML frontmatter validates with `name === folder` and non-empty third-person `description` (`<= 1024` chars).
- [ ] **Step 5: Disclose Heavy References** — Split bulky documentation into `references/<subtopic>.md` and wire every reference link directly into the `## Workflow` steps.  
  *Completion Criterion:* All files in `references/` exist, use forward slashes, and are explicitly linked inside `## Workflow`.
- [ ] **Step 6: Workspace Placement (Optional Global Sync)** — Store skills in `.agents/skills/<name>/`. Deploy to global config (`~/.gemini/config/skills/<name>/`) only when the user wants universal cross-project availability via `--sync`.  
  *Completion Criterion:* Skill lives cleanly in `.agents/skills/<name>/` (and matches global config byte-for-byte if `--sync` was requested).
- [ ] **Step 7: Ecosystem Verification Audit** — Run `node scripts/audit.js` (or `node .agents/skills/creating-skills/scripts/audit_skills.js`; append `--check-global` or `--sync` for opt-in global parity).  
  *Completion Criterion:* Audit exits with `status: "PASS"` and `findings_count: 0` (advisory `WARN` entries reviewed for cohesion).

---

## Instructions

### 1. The 3-Tier Reference Ladder
Structure skill knowledge according to progressive disclosure:
1. **Tier 1 (In-File Step):** The primary numbered workflow the agent executes in order. Must end on checkable completion criteria.
2. **Tier 2 (In-File Reference):** Brief operational tables, red flag lists, or heuristics needed during execution.
3. **Tier 3 (Disclosed Reference):** Deep domain guides, language-specific syntax catalogs, or heavy templates pushed into `references/<topic>.md` behind markdown links.

### 2. Standard Folder Hierarchy
```text
<skill-name>/
├── SKILL.md          # Required: Frontmatter, triggers, workflow, Tier 1/2 instructions
├── scripts/          # Optional: Zero-dependency CLI tools (~150-200 line guide)
├── examples/         # Optional: Reference implementations
├── resources/        # Optional: Static templates or assets
└── references/       # Optional: Tier 3 deep guides (~150-250 line guide)
```

### 3. YAML Frontmatter Standards
- **name:** Clear lowercase kebab-case (`verb-noun` or gerund, e.g., `writing-plans`, `root-cause-debug`, `verify-and-unslop`). Preserve canonical engineering terms; hyphens only; max 64 characters.
- **description:** Written in **third person**. Detail explicit triggers, keywords, and operational contexts. Max 1024 characters.

### 4. Anti-Rationalization Protocol & Red Flags
Agents experience pressure to bypass skill rules under context load. Close excuses explicitly:

| Agent Excuse / Rationalization | Reality & Binding Rule |
| :--- | :--- |
| *"This skill is too simple to need scouting."* | Familiarity hubris causes drift. Mandatory scout applies to new domain skills. |
| *"I'll write the files first and scout after."* | Post-hoc scouting is confabulation. Scout cards must precede code. |
| *"I am following the spirit, not the letter."* | Violating the letter of the rules violates the spirit of the rules. |
| *"Keeping everything in SKILL.md is more convenient."* | Attention dilutes across long documents. Disclose bulky guides behind Tier 3 pointers. |

**Red Flags — STOP Immediately:**
- Authoring new domain skills or scripts before user confirms scout evaluation cards.
- Artificially fragmenting cohesive code or prose solely to hit a line count (line budgets are advisory `WARN` guides, never reasons to degrade readability).
- First-person frontmatter descriptions or missing `references/*.md` workflow links.

### 5. Degrees of Freedom in Instruction Authoring
Calibrate instructions based on fragility:
- **High Freedom (Bullet points):** Heuristics and architectural decision factors.
- **Medium Freedom (Code blocks):** Idiomatic templates and structure guidelines.
- **Low Freedom (Exact commands):** Strict CLI invocations, file paths, and syntax constraints. Always use forward slashes (`/`).

### 6. Universal Cross-Harness Discovery & Optional Global Sync
The `.agents/skills/` structure is an open standard across modern agent harnesses:
- **Workspace Discovery:** `.agents/skills/<name>/` (supported across Antigravity, Claude Code, Cursor, Codex, OpenCode, and local runners).
- **Global Discovery Roots (Opt-In):**
  - Antigravity: `~/.gemini/config/skills/<name>/`
  - Claude Code: `~/.claude/skills/<name>/`
  - Universal CLI: `~/.agents/skills/<name>/`
- **Verification Modes:** Default `node scripts/audit.js` runs standalone checks so fresh clones and CI pass cleanly. Use `--check-global` for read-only two-way SHA-256 parity checks or `--sync` to copy workspace skills to global config and verify parity.

### 7. Skill Output Template
When asked to create a skill, format the output as:

#### [Folder Name]
- **Workspace:** `.agents/skills/[skill-name]/`
- **Global (optional):** `~/.gemini/config/skills/[skill-name]/`

#### [SKILL.md]
```markdown
---
name: [kebab-case-name]
description: [3rd-person description with triggers]
---

# [Skill Title]

## When to use this skill
- [Trigger 1]
- [Trigger 2]

## Workflow
- [ ] **Step 1: [Name]** — [Action] (Completion Criterion: [Binary check])

## Instructions
[Specific logic, code snippets, or rules]

## Resources
- [Link to scripts/ or references/]
```
