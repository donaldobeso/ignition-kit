# Subtraction, `deslop`, and `unslop` Checklist

Run this checklist against your branch diff (`git diff main...HEAD` or `git diff`) and any user-facing docs/PR text before committing. Keep behavior identical unless removing slop exposes a real bug.

---

## 1. Subtract Before You Add

Leave the codebase slightly simpler than you found it:

- [ ] **Dead weight removed first:** Delete unused imports, unreachable branches, orphaned files, commented-out code, and obsolete flags.
- [ ] **No speculative scaffolding:** Remove validators, parsers, config options, or fallbacks not required by the current spec or observed inputs.
- [ ] **No empty stubs:** Delete reference files, docs, or helpers that contain no novel content rather than keeping placeholders.
- [ ] **Observed usage over hypothetical edge cases:** Prefer solving the real case cleanly; document real boundaries instead of stacking hypothetical guards.

---

## 2. Code `deslop` Checklist (Diff-Scoped)

Scan only the diff and directly touched lines. Flag and clean:

- [ ] **Redundant comments:** Delete comments that restate the code (`// increment counter`, `// return result`). Keep only comments explaining *why* (non-obvious invariant, upstream quirk, or security trade-off).
- [ ] **Abnormal defensive wrappers:** Remove `try/catch` blocks, fallback defaults, or `if (!x)` guards on trusted internal paths where inputs are already validated at the boundary. Keep validation strictly at system boundaries (user input, network, disk, env).
- [ ] **Type suppressions / escape hatches:** Eliminate `as any`, `!`, `@ts-ignore`, `@ts-expect-error` (without a documented upstream issue), or `eslint-disable` added only to silence an error. Fix the underlying type contract instead.
- [ ] **Unnecessary nesting:** Flatten deeply nested `if`/`else` chains with early returns.
- [ ] **One-caller wrappers:** Collapse pass-through helpers that only rename or forward a single call without adding domain meaning.
- [ ] **Style drift:** Match the naming, error-handling, and module conventions already established in the file and surrounding repo.
- [ ] **Minimal diff:** Do not reformat or rewrite unrelated lines outside the task scope.

---

## 3. Prose `unslop` Checklist (Docs, READMEs, PRs & Chat Reports)

Scan text for common AI tells and rewrite cleanly while preserving exact meaning and tone:

| Pattern to Cut | Replace With |
| :--- | :--- |
| LLM buzzwords: *delve, tapestry, testament, pivotal, crucial, underscore, foster, synergy, landscape, enhance, vibrant, showcase, additionally* | Concrete verbs and facts naming the mechanism or number |
| Inflated copulas: *serves as, stands as, boasts, features* | *is* or *has* |
| *utilize, leverage* | *use* |
| *"Not just X, but Y"* framing | State the direct point |
| Throat-clearing padding: *"In order to"*, *"It is important to note that"* | *"To"*, or delete the wrapper |
| Trailing filler `-ing` clauses (*"...highlighting..."*, *"...ensuring..."*) | Delete, or write a separate factual sentence |
| Abstract metaphor nouns: *substrate, wedge, vector, nexus, paradigm, flywheel, north star* | The exact concrete noun (file, script, database, rule) |
| Forced groups of three | Use the actual number of points |
| Bold label restating its line (`**Performance:** Performance improved...`) | Delete the redundant label or add new detail |
| Decorative emojis in technical docs/code | Reserve emojis strictly for structured verdicts (`🟢`/`🟡`/`🔴`) |
| Chatbot openers/closers (*"Great question!"*, *"I hope this helps!"*) | Start directly with the answer; end with facts or next action |
| Vague attribution (*"experts recommend"*, *"best practices say"*) | Name the source/standard or cut it |

### Sentence & Style Hygiene
- **One name per thing:** Pick one term for each concept and repeat it consistently.
- **One idea per sentence:** Split any sentence that forces a re-read.
- **Active voice:** Name the actor doing the action unless unknown or irrelevant.
- **Straight quotes & sentence-case headings:** Avoid curly quotes and unnecessary Title Case.
- **Chat report balance:** Removing filler never removes clarity—still expand unfamiliar acronyms and explain the real-world bug/risk prevented in chat reports per `AGENTS.md` §7.

---

## 4. Re-Verification After Cleanup

If the subtraction or `deslop` pass edited any executable code, config, or script:

- [ ] Re-run the affected verification stages from `SKILL.md` (`verify-and-unslop`).
- [ ] Summarize what was deleted in 1–3 concise sentences in the final report.
