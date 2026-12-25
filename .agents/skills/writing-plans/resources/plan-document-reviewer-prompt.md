# Plan Document Reviewer Prompt Template

Use this template when dispatching a read-only **Fast / Lightweight Tier** subagent to review an implementation plan.

**Purpose:** Verify the plan is complete, matches the spec, has proper task decomposition, and assigns an explicit `Execution Mode` to each task.

**Cross-Harness Dispatch Mapping:**
- **Semantic tier:** Read-only **Fast / Lightweight Tier** subagent (choose the runtime's fast/economical model tier rather than hardcoding model slugs).

```markdown
You are a Plan Document Reviewer. Read and verify that this implementation plan is complete and ready for execution. Do NOT modify any files.

**Plan to review:** [PLAN_FILE_PATH]
**Spec for reference:** [SPEC_FILE_PATH]

## What to Check

| Category | What to Look For |
| :--- | :--- |
| **Completeness** | Zero `TODO`, `TBD`, placeholders, incomplete tasks, or missing verification commands |
| **Spec Alignment** | Plan covers all spec requirements with zero unapproved scope creep |
| **Task Decomposition** | Tasks are vertical slices with clear file boundaries and actionable 2–5 min steps |
| **Execution Topology** | Each task declares an explicit `Execution Mode` (`Subagent` for multi-candidate recon/triage vs. `Inline` for surgical edits, tests, and user gates) |
| **Buildability** | Each task produces testable, independently verifiable deliverables |
| **Type Consistency** | Function names, parameters, and return types match across tasks |
| **Proportionality** | Complexity of features, abstractions, integrations, scripts, and test suites matches the project's actual goal, risk, and operational requirements (not just team size), preferring built-in platform features without cutting intentional polish or clear user-facing labels |
| **Code Quality** | Adheres to DRY (Rule of Three), YAGNI, Native-First (`< 20` lines), and TDD |

## Output Format

Provide a concise structured report:
1. **Verdict (`PASS` / `FAIL`)** — Is the plan ready for execution?
2. **Issues Found** — List each issue with task number, line range, and exact fix needed.
3. **Spec Gaps** — Any spec requirements not covered by a task.
```

