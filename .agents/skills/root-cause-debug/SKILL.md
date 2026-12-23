---
name: root-cause-debug
description: Diagnoses and fixes bugs, red tests, type or lint errors, crashes, hangs, flaky checks, and broken UI by tracing to the first wrong decision before editing. Use when investigating any failure, writing a focused regression test, or recovering after failed fix attempts.
---

# Root-Cause Debug

Fixes the fault at its origin, not where it surfaced. Enforces observed evidence, `Root cause: <X> because <Y>`, **Attack the Premise** after two failed fixes, symptom-patch rejection, and pragmatic failing-first regression tests.

## When to Use This Skill
- Any failure: bug report, failing test, type/lint/build error, crash, hang, flaky check, or broken UI.
- Two fixes have failed to clear the same gate.
- Adding a focused regression test for a confirmed defect.

---

## Workflow

Complete steps in order. Do not apply a fix before Step 2 has observed evidence.

- [ ] **Step 1: Reproduce Minimally & Capture Evidence** — Run the narrowest failing test, command, or UI flow; capture the exact error output, stack trace, or runtime state.  
  *Completion Criterion:* Failure reproduced (or exact missing repro gap reported plainly to the user).
- [ ] **Step 2: Trace to First Fault & State Root Cause** — Ask "why" backward from the symptom until reaching the first wrong decision in code. Record `Root cause: <X> because <Y>` where `Y` is an observed mechanism.  
  *Completion Criterion:* One-line `Root cause: <X> because <Y>` grounded in tool output or runtime state (never a restated symptom).
- [ ] **Step 3: Attack the Premise (After 2 Failed Fixes)** — If 2 fixes sharing one assumption fail the same gate, STOP before Fix #3. Write the shared assumption in one sentence and run a check that would come out differently if that premise were false.  
  *Completion Criterion:* Either not triggered (`< 2` failed fixes), or premise written and tested directly with fresh evidence.
- [ ] **Step 4: Reject Symptom Patches** — Confirm whether the triggering state is legitimate or impossible. Fix impossible states at their producer instead of masking them at the crash site.  
  *Completion Criterion:* Proposed diff contains zero unjustified symptom patches (see red flags below).
- [ ] **Step 5: Add Failing Regression Check (Pragmatic TDD)** — When a cheap local test target exists, write the narrowest behavioral test first and verify it fails for the intended reason. Skip heavy/brittle harnesses and use the closest executable check instead.  
  *Completion Criterion:* Regression test fails before the fix for the right reason, or closest executable repro command is documented.
- [ ] **Step 6: Fix the Pattern & Verify** — Fix at `Y` across all affected call sites matching the same defect, rerun the regression check and surrounding suite, and include the `Root cause:` line in the reply.  
  *Completion Criterion:* Regression check and affected suite pass; deep digs include a suggested cheap always-on signal (type check, assertion, or lint rule).

---

## Instructions

### 1. Good vs. Bad `Root cause:` Statements

| Weak (Symptom Restated) | Strong (Observed Mechanism) |
| :--- | :--- |
| `Root cause: crash because user is undefined.` | `Root cause: profile render throws because getSession() returns null after token expiry and /profile skips the auth redirect guard.` |
| `Root cause: test fails because the lane is flaky.` | `Root cause: order test races because two specs share one SQLite table without transaction rollback or unique keys.` |
| `Root cause: layout breaks because height is wrong.` | `Root cause: footer clips on 375px screens because parent container locks h-screen with overflow-hidden instead of min-h-dvh.` |

### 2. Attack the Premise Checklist

When two fixes fail the same check, assume the shared premise is wrong:
1. Write the premise in one sentence: *"Every failed fix assumed `<premise>`."*
2. Inspect how failures cluster (inputs, timing, environments, callers) rather than only reading the final error line.
3. Design the smallest observation (log line, minimal script, isolated query) that distinguishes true from false.
4. Run that observation *before* editing production code again.
5. Remember the Tier 1 tripwire in `AGENTS.md`: at `>= 3` consecutive failed attempts, stop guessing and re-align with the user.

### 3. Symptom-Patch Red Flags

Do not merge any pattern below unless the `Root cause:` statement proves the handled state is legitimate (otherwise label it clearly as a temporary stopgap and report why the real fix is out of scope):

| Pattern | Why It Usually Hides the Bug |
| :--- | :--- |
| Optional chaining `?.` or null guard at crash site | Silences a producer returning an illegal `null`/`undefined`. |
| Empty or swallowing `try/catch` | Turns real failures into silent corruption or mystery downstream bugs. |
| `as any`, non-null `!`, `@ts-ignore`, `eslint-disable` | Disables the compiler/linter check instead of fixing the contract. |
| Retry loop, `sleep()`, or longer timeout | Masks race conditions, leaks, or slow queries. |
| `.skip`, weakened assertion, or blind snapshot update | Deletes the signal instead of fixing behavior. |
| Special-case `if` for the single failing input | Leaves sibling inputs broken. |
| Hardcoded return value for a computation | Breaks the next input immediately. |

### 4. Pragmatic TDD vs. Closest Executable Check

- **Write a failing test first** when a fast unit, component, or integration test already covers that path. Encode *intended behavior*, not internal implementation steps.
- **Skip creating a new harness from scratch** when reproduction needs broad mocking, production-only state, or slow external infrastructure. Use the narrowest executable check instead: a targeted repro script, API request check, CLI invocation, or focused browser assertion.
- **Check sibling call sites:** Before finishing, grep for the same faulty pattern elsewhere in the repo and fix all matching instances in scope.
- **Cheap always-on signal:** If diagnosing took a long dig, propose one lightweight guardrail (narrower type, boundary validation, structured log field, or lint rule) that would catch it on first look next time.

---

## Resources
- `AGENTS.md` — Tier 1 `>= 3` failed-attempt stop tripwire and **Attack the Premise** invariant.
