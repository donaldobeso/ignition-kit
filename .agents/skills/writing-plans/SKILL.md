---
name: writing-plans
description: Guides the creation of comprehensive implementation plans from specs or requirements. Use when the user has a spec, design, or requirements for a multi-step task and needs a structured plan before touching code.
---

# Writing Plans

## When to use this skill
- The user has a spec or requirements for a multi-step task, before touching code.
- You need to turn a design document into an actionable, bite-sized implementation plan.
- A project needs structured decomposition into tasks with clear boundaries and test cycles.

## Workflow
- [ ] Announce: "I'm using the writing-plans skill to create the implementation plan."
- [ ] Read and fully comprehend the spec/requirements.
- [ ] Run Scope Guard — If the project requires multi-subsystem architecture, C4 boundaries, or new service topology, redirect to `planning-projects` first.
- [ ] Execute Build vs. Adopt Gate — Evaluate native-first (<20 lines), vetted libraries, and proportionality against actual goal, risk, and operational requirements.
- [ ] Map out the file structure (files created/modified + responsibilities).
- [ ] Decompose into right-sized tasks (smallest unit with its own test cycle).
- [ ] Write bite-sized steps within each task (2-5 min each).
- [ ] Add the plan document header.
- [ ] Perform self-review (spec coverage, placeholder scan, type consistency, proportionality).
- [ ] Save the plan and offer execution handoff.

## Instructions

### 1. Overview Philosophy

Write implementation plans assuming the engineer has zero context for the codebase. Document everything they need: which files to touch, code, testing, docs to check, how to test. Give them the plan as bite-sized tasks. DRY (extract duplication at the third occurrence; prefer a little repetition over a wrong abstraction). YAGNI (no speculative abstractions; add interfaces only at real boundaries or real variation). Native-first (native implementation over new packages if <20 lines). Modern APIs with zero deprecations. TDD. Frequent commits. See the `writing-clean-code` skill for details.

Assume they are a skilled developer, but know almost nothing about the toolset or problem domain. Assume they don't know good test design very well.

### 2. Scope Guard (Macro vs. Micro Boundary)

Before decomposing code tasks, check the architectural readiness:
- If the spec requires architectural boundary definition, C4 container modeling, multiple deployable services, or technology trade-off records, STOP and route to `planning-projects`.
- `writing-plans` operates exclusively on execution plans within an established macro architecture.

### 3. Build vs. Adopt Gate

Before planning any custom implementation:
1. **The Native-First Test:** Can this logic be cleanly written in <20 lines of native code without external dependencies? If yes, plan a native implementation.
2. **The Vetted Adoption Test:** If the problem requires complex domain logic (e.g., protocol parsers, cryptography, zero-downtime database migrations), use `scouting-repositories` to scout battle-tested, permissively licensed libraries (MIT/Apache-2.0). Never write bespoke implementations for complex domain standards.
3. **The Proportionality Test:** Do the planned features, abstractions, integrations, scripts, and test suites match the project's actual goal, risk, and operational requirements (not just team size — a solo tool can still be complex)? Prefer built-in platform features over custom layers when they satisfy the need, without cutting intentional polish or clear user-facing labels.

### 4. File Structure

Before defining tasks, map out which files will be created or modified and what each one is responsible for. This is where decomposition decisions get locked in.

- Design units with clear boundaries and well-defined interfaces. Each file should have one clear responsibility.
- Prefer smaller, focused files over large ones that do too much (aim for under ~150–200 lines per file or component).
- Files that change together should live together. Split by responsibility, not by technical layer.
- In existing codebases, follow established patterns. If a file has grown unwieldy, including a split in the plan is reasonable.

This structure informs the task decomposition. Each task should produce self-contained changes that make sense independently.

### 5. Task Right-Sizing & Vertical Slicing

A task is the smallest unit that carries its own test cycle and is worth a fresh reviewer's gate:
- **Tracer-Bullet Vertical Slices:** Every task must cut a narrow but complete path through all necessary layers (schema, API, business logic, tests). Avoid horizontal slicing across technical layers. A completed slice must be verifiable on its own.
- **Wide Refactor Sequencing (Expand-and-Contract):** For changes with a wide blast radius (retyping a shared symbol, renaming database columns), avoid forcing a single massive edit. Sequence as expand-and-contract:
  1. *Expand:* Add the new form beside the old so nothing breaks.
  2. *Migrate:* Move call sites over in batches.
  3. *Contract:* Remove the old form once all callers are migrated.
- Fold configuration, setup, and documentation steps directly into the task whose deliverable needs them.
- Each task ends with an independently testable deliverable.

### 6. Bite-Sized Granularity & The Proportion Rule

**The Proportion Rule:** A plan longer than the code it describes has written the code instead. If code blocks dominate the document, replace full function bodies with exact signatures, test names, and assertions. A code body appears only for a complex algorithm that the signature and tests do not determine.

**Unambiguous Steps (2-5 minutes each):**
Every step must let the implementer write exactly one reasonable thing:
- **Test step:** Test name, assertions, and expected failure mode.
- **Run step:** Exact CLI command to verify it fails (`Expected: FAIL with "..."`).
- **Implementation step:** Exact file path, function signature, parameters, and return type.
- **Verify step:** Exact CLI command to verify it passes (`Expected: PASS`).
- **Commit step:** Git commit command with clear semantic message.

### 7. Plan Document Header

Every plan MUST start with this header:

```markdown
# [Feature Name] Implementation Plan

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

## Global Constraints

[The spec's project-wide requirements — version floors, dependency limits,
naming and copy rules, platform requirements — one line each, with exact
values copied verbatim from the spec. Every task's requirements implicitly
include this section.]

---
```

### 8. Task Structure Template

````markdown
### Task N: [Component Name]
**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py:123-145`
- Test: `tests/exact/path/to/test.py`

**Execution Mode:** `[Subagent (Fast Triage) | Subagent (Isolated Task) | Inline (Primary Agent) | Hybrid]`

**Interfaces:**
- Consumes: [what this task uses from earlier tasks — exact signatures]
- Produces: [what later tasks rely on — exact function names, parameter and return types]

- [ ] **Step 1: Write the failing test**
```python
def test_specific_behavior():
    result = function(input)
    assert result == expected
```
- [ ] **Step 2: Run test to verify it fails**
Run: `pytest tests/path/test.py::test_name -v` (`Expected: FAIL with "function not defined"`)
- [ ] **Step 3: Write minimal implementation**
```python
def function(input):
    return expected
```
- [ ] **Step 4: Run test to verify it passes**
Run: `pytest tests/path/test.py::test_name -v` (`Expected: PASS`)
- [ ] **Step 5: Commit**
```bash
git add tests/path/test.py src/path/file.py && git commit -m "feat: add specific feature"
```
````

### 9. No Placeholders

Every step must contain the actual content an engineer needs. These are **plan failures** — never write them:
- "TBD", "TODO", "implement later", "fill in details"
- "Add appropriate error handling" / "add validation" / "handle edge cases"
- "Write tests for the above" (without actual test names and assertions)
- "Similar to Task N" (repeat the contract — the engineer may read tasks out of order)
- Steps that describe what to do without concrete file paths, signatures, assertions, and verification commands (note: per the Proportion Rule above, full function bodies are required only for complex or non-obvious algorithms not determined by signature and tests)
- References to types, functions, or methods not defined in any task

### 10. Self-Review

After writing the complete plan, check it with fresh eyes (inline or via a **Fast / Lightweight Subagent** using the [Plan Document Reviewer Prompt](resources/plan-document-reviewer-prompt.md)):

1. **Spec coverage:** Skim each section/requirement in the spec. Can you point to a task that implements it? List any gaps.
2. **Placeholder scan:** Search for red flags — any patterns from the "No Placeholders" section above. Fix them.
3. **Type consistency:** Do the types, method signatures, and property names used in later tasks match what was defined in earlier tasks?
4. **Execution topology:** Does each task specify the right `Execution Mode` (Fast/Lightweight Subagent for parallel recon/triage vs. Inline Primary Agent for surgical edits, tests, and user gates)?
5. **Proportionality check:** Do features, abstractions, integrations, scripts, and test suites match the project's actual goal, risk, and operational requirements (preferring built-in platform features without cutting intentional polish or clear user-facing labels)?

If you find issues, fix them inline. If you find a spec requirement with no task, add the task.

### 11. Execution Handoff

Save the plan to `docs/plans/<slug>.md` (or the repository's existing plans directory) and offer execution choice:

> "Plan complete and saved to `docs/plans/<slug>.md`. Execution options:
> 1. **Inline Execution (default with Orchestrator)** — Execute tasks sequentially phase-by-phase with human verification gates; Orchestrator handles planner/executor handoffs natively
> 2. **Hybrid Task-Level Execution** — Same sequential ownership, delegating parallel multi-candidate recon and independent doc reviews to read-only Fast/Lightweight subagents
> 3. **Subagent-Driven** — Dispatch a fresh isolated subagent per self-contained task, reviewing between tasks
> Which approach?"

## Resources
- [Plan Document Reviewer Prompt](resources/plan-document-reviewer-prompt.md) (for subagent-based review)

