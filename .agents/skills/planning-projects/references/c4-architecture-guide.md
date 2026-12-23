# C4 Architectural Modeling Guide

Use Simon Brown's C4 model (Context & Container levels) to visualize software architecture clearly without UML overhead.

## Core Architectural Invariants
1. **Scope Title:** Always specify the system name and architectural boundary in the diagram title.
2. **Mandatory Technology:** Every Container must declare its exact runtime, framework, or storage technology (e.g., `Node.js / Express`, `PostgreSQL 16`, `Redis 7`, `Go / Chi`).
3. **Intent-Driven Relations:** Never use bare verbs like *"Uses"* or *"Calls"*. State both the operational intent and the communication protocol (e.g., `"Submits orders [HTTPS/REST]"`, `"Reads active session [gRPC]"`).
4. **Context & Container are Sufficient:** Context (system boundaries) + Container (deployable services & datastores) cover 95% of engineering needs. Component-level diagrams should be used only for deeply complex internal engines.

---

## Mermaid C4 Container Template

Use this format when generating architecture diagrams:

```mermaid
C4Container
    title Container Diagram for [System Name]

    Person(user, "User / Role", "Primary user of the system")

    System_Boundary(boundary_id, "System Boundary Name") {
        Container(web_app, "Frontend Application", "Next.js / TypeScript", "Delivers client user interface")
        Container(api_gateway, "API Gateway", "Go / Chi", "Authenticates tokens, applies rate limits, routes requests")
        Container(core_service, "Core Service", "Rust / Axum", "Executes business logic and workflows")
        ContainerDb(primary_db, "Primary Database", "PostgreSQL 16", "Stores transactional domain state")
        ContainerDb(cache_store, "Cache & State Store", "Redis 7", "Caches hot queries and session state")
    }

    System_Ext(external_service, "External Service / API", "Third-party payment or notification gateway")

    Rel(user, web_app, "Interacts via browser", "HTTPS")
    Rel(web_app, api_gateway, "Dispatches user requests", "HTTPS/JSON")
    Rel(api_gateway, core_service, "Routes verified RPC calls", "gRPC")
    Rel(core_service, primary_db, "Persists entity state", "SQL / TLS")
    Rel(core_service, cache_store, "Queries cache and locks", "RESP")
    Rel(core_service, external_service, "Dispatches webhooks", "HTTPS/REST")
```
