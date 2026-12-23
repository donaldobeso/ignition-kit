---
name: writing-clean-code
description: Applies pragmatic clean-code principles (practical SOLID, modularity, simplicity) to avoid over-engineering. Use when authoring new modules, refactoring messy code, reviewing code for complexity, or deciding whether to introduce an abstraction, interface, or design pattern.
---

# Writing Clean Code

Pragmatic principles that favor readable, simple code over textbook ceremony. Every rule is a default, not a dogma: apply it only when it solves a real problem in front of you.

## When to use this skill
- Writing a new module, class, or service.
- Refactoring code that is tangled, duplicated, or hard to follow.
- Reviewing code for over-engineering or missing structure.
- Deciding whether to add an interface, factory, strategy, or shared helper.

## Workflow
- [ ] Identify what the code must do today (ignore speculative future needs).
- [ ] Check each unit for a single job (SRP) and clear boundaries.
- [ ] Check unit and file size: keep under ~150–200 lines, extract when larger.
- [ ] Look for real variation or real boundaries before adding abstraction.
- [ ] Count duplication; extract only at the third occurrence.
- [ ] Verify dependency budget: write natively if under ~20 lines; audit OpenSSF currency (< 12 mo) and OSV advisories before adopting external packages.
- [ ] Verify API currency: ensure modern, non-deprecated language/SDK methods.
- [ ] Check input safety: ensure parameterized queries and safe builders.
- [ ] Remove anything unused or speculative (YAGNI).
- [ ] Re-read names and structure: could a newcomer follow it without comments?
- [ ] Run the review checklist below.

## Instructions

### 1. Pragmatic SOLID

| Principle | Rule | Guidance |
| :--- | :--- | :--- |
| **SRP** | Keep | Each class and method does one job. |
| **OCP** | Conditional | Use polymorphism only when real variation exists (several export formats, several providers). Otherwise a plain `if` is simpler. |
| **LSP** | Sidestep | Prefer composition over inheritance; the problem never arises. |
| **ISP** | Fold in | Keep interfaces small. No dedicated rule needed. |
| **DIP** | Narrowed | Use interfaces and DI for things you would swap or mock (API, storage, navigation), not every class. |

### 2. Modularity & Composability

- **Separation of concerns:** Split only along layers the project actually has.
- **High cohesion, low coupling:** Things that change together live together; modules know little about each other.
- **Small public surface:** Expose the minimum; keep internals private.
- **Unit & file size:** Maximum ~150–200 lines per file or component. Extract sub-modules or helpers when exceeding this threshold.
- **No circular dependencies.**
- **Pure functions / immutability:** Use for calculations and data transformations. Not required for UI state or view models.

### 3. Simplicity

- **KISS + YAGNI:** Build the simplest thing that works now; do not add features or abstractions for hypothetical needs.
- **Rule of Three (DRY):** Extract duplication once it appears three times. Prefer a little repetition over a wrong abstraction.
- **Native-first / Dependency budget:** If functionality can be implemented cleanly in under ~20 lines of native code, write it natively without adding a third-party dependency. Prefer official, actively maintained SDKs over abandoned wrappers. Evaluate candidate packages against **OpenSSF & OSV health criteria**:
  - **Commit Currency (< 12 months):** Reject unmaintained packages or repos with stale commits and unaddressed issue backlogs.
  - **Security Advisory Audit:** Verify via `scouting-repositories` (`inspect`, `advisories`) that the package has zero open High/Critical CVEs or unresolved GHSA advisories.
  - **Transitive Dependency Surface:** Avoid micro-packages that pull heavy dependency trees for simple, single-file capabilities.

### 4. Safety & Maintainability

- **Modern syntax & zero deprecations:** Target actively supported language standards and current SDK versions matching the project's runtime. Never introduce deprecated APIs, obsolete lifecycle methods, or legacy module patterns (e.g., CommonJS when ESM is configured). Upgrade deprecated calls when touching existing code; verify modern syntax directly via `scraping-web` doc presets (`docs.rs`, `pkg.go.dev`, `python.org`, `developer.mozilla.org`).
- **Security guardrails:** Always use parameterized queries or safe query builders. Never concatenate raw user input into SQL queries or shell executions.
- **Self-documenting code:** Names explain intent; comments explain *why*, not *what*.
- For failure handling, defer to the `error-handling-patterns` skill.

### 5. Over-engineered vs. pragmatic

```python
# Over-engineered: factory + strategy for one format
class ExporterFactory:
    def create(self, fmt): return {"csv": CsvExporter}[fmt]()

# Pragmatic: one format today, plain function
def export_csv(rows): ...
```

```python
# Pragmatic: real variation (3 formats, more expected) justifies polymorphism
EXPORTERS = {"csv": export_csv, "json": export_json, "xml": export_xml}
def export(rows, fmt): return EXPORTERS[fmt](rows)
```

### 6. Review checklist

- [ ] Does each class/method do one job?
- [ ] Is every interface/factory/strategy justified by real variation or a real boundary?
- [ ] Is inheritance used where composition would do?
- [ ] Is any abstraction extracted from fewer than three duplicates?
- [ ] Is the file/component within the ~150–200 line threshold?
- [ ] Can any new dependency be cleanly replaced with <20 lines of native code?
- [ ] Has any proposed package passed OpenSSF currency (< 12 mo) and OSV vulnerability gates?
- [ ] Are any deprecated APIs, obsolete syntax, or outdated library methods introduced?
- [ ] Are all database queries and shell commands strictly parameterized?
- [ ] Is anything unused or speculative still present?
- [ ] Any circular dependencies or oversized public surfaces?

### 7. Clean Code Red Flags

| Agent Rationalization | Reality & Binding Rule |
| :--- | :--- |
| *"A package exists for this, so I shouldn't reinvent the wheel."* | If it takes < 20 lines of native standard library code, an external dependency adds unneeded supply chain surface and maintenance overhead. |
| *"I'll add an interface/factory now in case we need another implementation later."* | Premature abstraction creates cognitive debt. Apply Rule of Three: write concrete code first, abstract only when multiple concrete implementations exist today. |
| *"It's just a quick script, so we don't need to check CVE advisories."* | Abandoned dependencies rot quickly. Verify commit currency (< 12 mo) and advisories before install. |
| *"I'll split this cohesive file into multiple micro-files to be extra modular."* | Modularity targets cohesion, not artificial fragmentation. Keep related logic unified within the ~150–200 line design guideline. |

## Resources
- `AGENTS.md` — Root project constitution containing the always-on coding baseline.
