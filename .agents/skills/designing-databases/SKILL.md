---
name: designing-databases
description: Designs production-grade database schemas, engine constraints, performant indexes, and zero-downtime migration workflows across PostgreSQL, MySQL, and SQLite. Use when creating schemas, adding migrations, optimizing queries, diagnosing locks, or tuning indexes.
---

# Designing Databases

Design resilient relational schemas, enforce engine-level constraints, optimize access paths with precise indexes, and execute zero-downtime migrations without table locking.

## When to use this skill
- Designing greenfield database schemas or modeling new entity relationships.
- Adding, altering, or removing columns, tables, foreign keys, or constraints.
- Writing migrations in TypeScript (Prisma, Drizzle), Python (Alembic), Go (golang-migrate, SQLC), Rust (sqlx), or raw SQL.
- Diagnosing slow queries using `EXPLAIN (ANALYZE, BUFFERS)` and selecting optimal indexes.
- Mitigating DDL lock hazards, table lockouts, and lock queue starvation.

---

## Workflow

Copy and track progress with this checklist:

- [ ] **Step 1: Normalize & Model Topology** — Model in 3NF baseline. Choose explicit numeric/text types, UTC timestamps, and UUIDv7/bigint primary keys. Denormalize only with measured read-scale justification.
- [ ] **Step 2: Enforce Engine Constraints** — Guarantee data integrity at the database engine level (NOT NULL, foreign keys with explicit `ON DELETE`, CHECK constraints, and unique constraints).
- [ ] **Step 3: Index Access Paths** — Read [indexing-guide.md](references/indexing-guide.md) to design covering and composite indexes based on query workload (following the Equality -> Range -> Sort column ordering rule).
- [ ] **Step 4: Lock-Safe Migration Planning** — Read [lock-safety-checklist.md](references/lock-safety-checklist.md) to inspect migration DDL for blocking operations. Enforce short lock timeouts (`SET lock_timeout = '2s'`), concurrent index builds, and non-blocking constraint validation.
- [ ] **Step 5: Expand-and-Contract Deployment** — Read [migration-playbook.md](references/migration-playbook.md) for breaking schema mutations (renaming, splitting, type changes) to execute multi-phase expand, dual-write, batched backfill, cutover, and contract.

---

## Instructions

### 1. The 4 Golden Rules of Relational Schema Design

1. **Integrity at the Engine Level:** Never rely solely on application code for data integrity. Use foreign keys, `CHECK` constraints, non-nullability, and domain constraints directly in the database engine.
2. **Deterministic Primary Keys:** Prefer `BIGINT GENERATED ALWAYS AS IDENTITY` for purely internal auto-incrementing surrogate keys, or `UUIDv7` when client-generated or globally unique sortable IDs are required. Avoid random `UUIDv4` for high-write clustered indexes due to B-Tree page fragmentation.
3. **Always Store Timestamps in UTC:** Use `TIMESTAMPTZ` (PostgreSQL) or `DATETIME` (MySQL with UTC convention). Never store naive timestamps without timezone awareness.
4. **Strict Lock Budgets:** Every production DDL script must set an explicit, aggressive lock timeout (`SET lock_timeout = '2s'`) and statement timeout (`SET statement_timeout = '1h'`) to prevent lock queue starvation.

### 2. Index Selection Matrix

| Engine Access Pattern | Recommended Index Type | Example Use Case |
| :--- | :--- | :--- |
| **Exact match (`=`), Range (`<`, `>`), Prefix (`LIKE 'a%'`), Sorting (`ORDER BY`)** | **B-Tree** (Default) | `WHERE tenant_id = ? AND status = ? ORDER BY created_at DESC` |
| **JSONB containment (`@>`), Full-text search, Array overlap (`&&`)** | **GIN** (Generalized Inverted) | `WHERE metadata @> '{"role": "admin"}'` or tag search |
| **Geospatial (`ST_DWithin`), Multidimensional ranges (`&&`, `&<`)** | **GiST** (Generalized Search Tree) | PostGIS coordinates, IP address ranges, booking intervals |
| **Naturally ordered, append-only massive time-series tables (millions of rows)** | **BRIN** (Block Range Index) | Append-only audit logs or sensor telemetry ordered by `created_at` |

### 3. Database Design Red Flags

| Agent Rationalization | Reality & Binding Rule |
| :--- | :--- |
| *"I'll just add `ALTER TABLE users ADD COLUMN bio text NOT NULL DEFAULT ''` directly."* | On older engines or with volatile defaults, this rewrites the entire table under an AccessExclusiveLock. On modern PostgreSQL, static defaults are safe, but non-static or unvalidated additions freeze traffic. Check engine version and lock safety first. |
| *"I'll rename this column in one migration; the ORM will update automatically."* | Renaming a column instantly breaks running application instances executing the previous deployment. Use the Expand-and-Contract pattern (add new column -> dual-write -> backfill -> cutover -> drop old). |
| *"We don't need foreign keys because the ORM enforces relations."* | Background scripts, manual queries, data fixes, and race conditions bypass ORM hooks. Always enforce foreign keys at the engine level. Add them with `NOT VALID` and validate separately to prevent table locking. |
| *"I'll index every column that appears in any `WHERE` clause."* | Every index adds overhead to writes and uses memory. Design composite indexes using the Equality -> Range -> Sort rule and verify actual execution paths via `EXPLAIN (ANALYZE, BUFFERS)`. |

---

## Resources & Polyglot Reference Guides

- **[Lock Safety & Hazard Checklist](references/lock-safety-checklist.md):** Complete catalog of blocking DDL hazards, lock hierarchy, lock timeouts, table rewrite traps, and queue starvation mitigation across PostgreSQL, MySQL, and SQLite.
- **[Zero-Downtime Migration Playbook](references/migration-playbook.md):** The 5-step Expand-and-Contract pattern, online `NOT NULL` check constraint recipe, online index replacement, and polyglot migration templates for TypeScript, Python, Go, Rust, and SQL.
- **[Indexing & Query Optimization Guide](references/indexing-guide.md):** Decision tree for B-Tree, GIN, GiST, and BRIN, composite column ordering rules, partial indexes, and reading `EXPLAIN (ANALYZE, BUFFERS)` query plans.
