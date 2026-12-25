---
name: brainstorming-ideas
description: "Guides collaborative brainstorming to turn ideas into fully formed designs and specs. Use before any creative work — creating features, building components, adding functionality, or modifying behavior. Explores user intent, requirements, and design before implementation."
---

# Brainstorming Ideas Into Designs

Help turn ideas into fully formed designs and specs through natural collaborative dialogue.

Start by understanding the current project context, then batch independent clarifying questions into one concise message (asking a single question only when its answer branches everything else). Once you understand what you're building, present the design and get user approval.

> [!CAUTION]
> **DESIGN GATE:** For creative or architectural work, do NOT write code, scaffold projects, or take implementation actions until you have presented a design and the user has approved it.

## When to use this skill
- Before non-trivial creative or architectural work: creating new features, building components, introducing new workflows, adding domain functionality, or modifying architectural behavior.
- When the user has an idea that needs refinement into a concrete specification.
- When requirements are open-ended or ambiguous.

## Scope Calibration & Direct Maintenance Exemption

- **Direct Maintenance Exemption:** Straightforward maintenance tasks (typo fixes, direct configuration tweaks, single-parameter changes, or obvious bugfixes where the user explicitly specifies the change) bypass the brainstorming loop. Execute directly with a concise summary.
- **Creative & Architectural Features:** For non-trivial work (a new utility, a new endpoint, a schema change, a new UI component), this design loop is mandatory. The design can be concise (a few sentences for smaller features), but you MUST align with the user before implementing.
- **Proportional Complexity Check:** Scale design depth and proposed features, architecture, infrastructure, integrations, and scripts across *any* layer to the project's actual goal, risk, and operational requirements (not just team size — a solo tool can still be complex). Prefer built-in platform features over custom layers when they satisfy the need; do not cut intentional polish or clear user-facing labels to trim scope.

## Greenfield Kickoff Mode (New Projects)

When starting a brand-new repository from scratch:
1. Run a compact intake: **Goal**, **Target Audience**, **Non-Goals / Anti-Goals**, **Hard Constraints**, **Operational Complexity & Risk**, and **First Shippable Deliverable**.
2. Apply **The Algorithm**: question every assumed requirement and delete unnecessary scope before picking a framework or stack.
3. Select the minimal profile set from `profiles.json` (always `core` + only the domain profiles needed now) and check `radar/` on demand to avoid reinventing wheels.
4. Populate the repo's tailored `AGENTS.md` and initial spec at `docs/specs/001-initial-spec.md`.
5. Hand off to `writing-plans` (or `planning-projects` first for multi-service architectures).

## Workflow

You MUST complete these items in order:

- [ ] **Explore project context** — check files, docs, recent commits
- [ ] **Ask clarifying questions** — batch independent questions into one concise message (single question only if its answer branches everything else); understand purpose, constraints, and success criteria
- [ ] **Prior art reconnaissance** — for non-trivial architectural patterns, scout open-source solutions
- [ ] **Propose 2-3 approaches** — grounded in verified prior art with trade-offs and your recommendation
- [ ] **Present design** — in sections scaled to their complexity, get user approval after each section
- [ ] **Write design doc** — save to `docs/specs/` (or agreed repo location) and commit
- [ ] **Spec self-review** — quick inline check for placeholders, contradictions, ambiguity, scope, and proportionality
- [ ] **User reviews written spec** — ask user to review the spec file before proceeding
- [ ] **Transition to implementation** — invoke writing-plans skill to create implementation plan

## Instructions

### 1. Understanding the Idea

- Check out the current project state first (files, docs, recent commits)
- **Apply The Algorithm first:** Question assumed requirements and cut unnecessary features or layers before exploring designs.
- Before asking detailed questions, assess scope: if the request describes multiple independent subsystems (e.g., "build a platform with chat, file storage, billing, and analytics"), flag this immediately. Don't spend questions refining details of a project that needs to be decomposed first.
- If the project is too large for a single spec, help the user decompose into sub-projects: what are the independent pieces, how do they relate, what order should they be built? Then brainstorm the first sub-project through the normal design flow. Each sub-project gets its own spec → plan → implementation cycle.
- For appropriately-scoped projects, batch independent clarifying questions into one concise message; ask a single question only when its answer branches everything else
- Prefer multiple choice questions when possible, and lead with one clear recommended default on straightforward trade-offs (open-ended is fine when intent is unclear)
- Focus on understanding: purpose, constraints, operational complexity and risk, and success criteria
- **Define Goals, Non-Goals, and Anti-Goals:** Clarify what the feature must achieve (goals), what is out of scope (non-goals), and what would make it an active failure even if it technically works (anti-goals).

### 2. Prior Art Reconnaissance & Exploring Approaches

- **When to Scout:** If the idea involves non-trivial architectural components (auth, state machines, queues, caching, database schemas), run a quick 30-second reconnaissance before proposing options:
  ```bash
  node "<skill-path>/../scouting-repositories/scripts/github_scout.js" search "<topic>" --limit 3
  # Or zero-token web fallback:
  node "<skill-path>/../scraping-web/scripts/web_scraper.js" search "<topic> architecture pattern" --limit 3
  ```
  *(Cosmetic tweaks, pure UI copy, or single-function changes bypass this gate).*
- **Ground the Approaches:** Propose 2-3 different approaches with trade-offs. Each approach must cite at least one verified open-source reference pattern or standard rather than speculative guesses.
- Present options conversationally with your recommendation and reasoning. Lead with your recommended option and explain why.

### 3. Presenting the Design

- Once you believe you understand what you're building, present the design
- Scale each section to its complexity: a few sentences if straightforward, up to 200-300 words if nuanced
- Ask after each section whether it looks right so far
- Cover: architecture, components, data flow, error handling, testing
- Be ready to go back and clarify if something doesn't make sense

### 4. Design for Isolation and Clarity

- Break the system into smaller units that each have one clear purpose, communicate through well-defined interfaces, and can be understood and tested independently
- For each unit, you should be able to answer: what does it do, how do you use it, and what does it depend on?
- Can someone understand what a unit does without reading its internals? Can you change the internals without breaking consumers? If not, the boundaries need work.
- Aim for high cohesion, low coupling, a small public surface, and no circular dependencies. Prefer composition over inheritance.
- Introduce interfaces or abstractions only at real boundaries (API, storage, navigation) or where real variation exists; otherwise keep it simple. See the `writing-clean-code` skill.
- Smaller, well-bounded units are also easier to work with — you reason better about code you can hold in context at once, and your edits are more reliable when files are focused.

### 5. Working in Existing Codebases

- Explore the current structure before proposing changes. Follow existing patterns.
- Where existing code has problems that affect the work (e.g., a file that's grown too large, unclear boundaries, tangled responsibilities), include targeted improvements as part of the design.
- Don't propose unrelated refactoring. Stay focused on what serves the current goal.

### 6. After the Design

**Documentation:**
- Write the validated design (spec) to `docs/specs/<slug>.md` (or the repository's existing specs directory)
- Commit the design document to git

**Spec Self-Review:**
After writing the spec document, review it with fresh eyes (inline for small specs, or via a **Fast / Lightweight Subagent** using the [Spec Document Reviewer Prompt](resources/spec-document-reviewer-prompt.md) for complex specs):

1. **Placeholder scan:** Any "TBD", "TODO", incomplete sections, or vague requirements? Fix them.
2. **Internal consistency:** Do any sections contradict each other? Does the architecture match the feature descriptions?
3. **Scope & proportionality check:** Is this focused enough for a single implementation plan, and does the complexity of features, infrastructure, integrations, and scripts match the actual goal, risk, and operational requirements without cutting intentional polish or clear user-facing labels?
4. **Ambiguity check:** Could any requirement be interpreted two different ways? If so, pick one and make it explicit.

Fix any issues inline before presenting to the user.

**User Review Gate:**
After the spec review loop passes, ask the user to review the written spec before proceeding:

> "Spec written and committed to `docs/specs/<slug>.md`. Please review it and let me know if you want to make any changes before we start writing out the implementation plan."

Wait for the user's response. If they request changes, make them and re-run the spec review loop. Only proceed once the user approves.

**Implementation:**
- Invoke the writing-plans skill to create a detailed implementation plan. Do NOT invoke any other skill.

### 7. Ideation Red Flags

| Agent Rationalization | Reality & Binding Rule |
| :--- | :--- |
| *"I'll offer options immediately to save the user effort."* | Options steer and bias the design. Ask the user to describe the problem and requirements first. |
| *"I'll assume sensible defaults without mentioning them."* | State your defaults out loud. A default the user never heard is one they could not reject. |
| *"They said 'sounds good' to the general concept."* | Approval covers only what was explicitly written. Unwritten details are unapproved. |
| *"This is too small to record anti-goals."* | Unexamined anti-goals in small features are where silent bugs and regressions originate. |

## Key Principles

- **Batch independent questions** — Combine independent questions into one concise message; ask a single question only when its answer branches everything else
- **Multiple choice + recommended default** — Easier to answer than open-ended; lead with one clear default on straightforward trade-offs
- **YAGNI ruthlessly** — Remove unnecessary features from all designs
- **Explore alternatives** — Always propose 2-3 approaches before settling
- **Incremental validation** — Present design, get approval before moving on
- **Be flexible** — Go back and clarify when something doesn't make sense

## Resources
- [Spec Document Reviewer Prompt](resources/spec-document-reviewer-prompt.md) (for subagent-based spec review)
