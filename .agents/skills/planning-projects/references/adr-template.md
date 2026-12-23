# Architectural Decision Record (ADR) Template

Use this format to document architectural decisions. Store records in `docs/adr/YYYY-MM-DD-<title>.md`.

## Title: ADR [Number]: [Descriptive Title in Imperative Form]
- **Status:** [Proposed | Accepted | Superseded | Deprecated]
- **Date:** [YYYY-MM-DD]
- **Author(s):** [Names/Roles]
- **Deciders:** [Key stakeholders]

---

### 1. Context & Problem Statement
Describe the forces, technical context, and business constraints that influence the decision:
- What problem are we solving?
- What constraints (performance, latency, cost, regulatory, deadlines) exist?

### 2. Decision
State the chosen solution clearly in active voice ("We will..."):
- What component, pattern, or technology are we adopting?
- Where is the architectural boundary drawn?

### 3. Rationale & Alternatives Considered
Detail why this option won out over alternatives:

| Option | Pros | Cons / Risks | Verdict |
| :--- | :--- | :--- | :--- |
| **Option A (Chosen)** | [Key benefit] | [Known trade-off] | **Adopted** |
| **Option B** | [Key benefit] | [Fatal drawback / cost] | Rejected |
| **Option C** | [Key benefit] | [Complexity / maturity] | Rejected |

### 4. Consequences
Outline the impact on the system:
- **Positive:** What improves? (e.g., lower latency, modular isolation)
- **Negative / Trade-offs:** What gets harder? (e.g., eventual consistency, new operational overhead)
- **Neutral:** What changes operationally without positive/negative impact?

### 5. Implementation Roadmap
- Link to corresponding implementation plan in `writing-plans`.
