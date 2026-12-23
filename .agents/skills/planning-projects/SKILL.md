---
name: planning-projects
description: Designs macro-level system architectures, C4 container boundaries, ADRs, milestone roadmaps, and risk matrices. Use when starting large features, multi-subsystem projects, or greenfield system designs before writing code.
---

# Planning Projects (Macro Architecture)

Transforms high-level business and technical requirements into sound, durable system architectures, C4 diagrams, Architectural Decision Records (ADRs), and phased milestone roadmaps.

## When to use this skill
- Architecting a multi-subsystem feature or greenfield system.
- Defining component boundaries, communication protocols, and data ownership.
- Documenting major architectural decisions (ADRs) and trade-offs.
- Developing phased milestone roadmaps with risk assessment.
- *Boundary:* For micro-level TDD task decomposition and code diffs, hand off to `writing-plans`.

---

## Workflow

Copy and track progress with this checklist:

- [ ] **Step 1: Requirements & Constraints Framing** — Define business goals, scale targets (QPS, storage), and technical constraints.
- [ ] **Step 2: C4 Container Boundary Design** — Read [c4-architecture-guide.md](references/c4-architecture-guide.md) to map deployable containers, protocols, and data ownership.
- [ ] **Step 3: Architectural Decision Records (ADRs)** — Read [adr-template.md](references/adr-template.md) to author ADRs for key technology selections and trade-offs.
- [ ] **Step 4: Risk Matrix & Failure Mode Analysis** — Identify bottlenecks, data loss risks, and mitigations.
- [ ] **Step 5: Phased Milestone Roadmap** — Break system delivery into sequential, independently verifiable milestones.
- [ ] **Step 6: Handoff Gate to `writing-plans`** — Route individual milestones to `writing-plans` for execution.

---

## Instructions

### 1. Architectural Boundaries & C4 Modeling
- Identify distinct deployable containers: Web apps, API gateways, background workers, and datastores.
- Every container MUST specify its technology stack and communication protocol.
- Render visual boundaries with Mermaid C4 syntax (see [C4 Architecture Guide](references/c4-architecture-guide.md)).

### 2. Architectural Decision Records (ADRs)
Document non-trivial technical trade-offs using the lightweight ADR standard:
- Document context, forces, selected decision, evaluated alternatives, and consequences.
- Reference template: [ADR Template](references/adr-template.md).

### 3. Risk Matrix & Failure Mode Analysis
For every subsystem, audit failure modes across:
- **Data Integrity:** What happens during network partitions or database disconnects?
- **Operational Scalability:** Rate limits, concurrency bottlenecks, backpressure.
- **Security & Blast Radius:** Auth boundaries, least privilege, zero-trust perimeter.

### 4. Milestone Roadmap Format
Structure macro roadmaps chronologically:

```markdown
### Milestone M1: Core Data & Ingestion Foundation
- **Deliverable:** Database schemas, migration pipeline, baseline API gateway routing.
- **Verification Gate:** Integration test suite validates data consistency under concurrency.
- **Execution Target:** Hand off to `writing-plans` as `m1_execution_plan.md`.

### Milestone M2: Service Orchestration & Processing
- **Deliverable:** Worker services, queue consumers, state machine engine.
- **Verification Gate:** End-to-end benchmark meets throughput and latency targets.
- **Execution Target:** Hand off to `writing-plans` as `m2_execution_plan.md`.
```

### 5. Execution Handoff Gate
When macro architecture is finalized:
- Never write granular code diffs or TDD loops directly in `planning-projects`.
- Route the active milestone to [`writing-plans`](../writing-plans/SKILL.md) to generate bite-sized 2–5 minute task plans.

---

## Resources
- [ADR Template](references/adr-template.md)
- [C4 Architectural Modeling Guide](references/c4-architecture-guide.md)
