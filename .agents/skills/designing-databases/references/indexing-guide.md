# Indexing & Query Optimization Guide

This guide details index architecture, composite column ordering rules, partial index optimizations, and query plan diagnostics via `EXPLAIN (ANALYZE, BUFFERS)`. Scouted and codified from `supabase/index_advisor` and PostgreSQL internals.

---

## 1. Index Architecture & Decision Tree

Selecting the wrong index type degrades write throughput and bloats memory. Follow this selection rubric:

```text
                                [ Query Filter Pattern ]
                                           │
         ┌───────────────────┬─────────────┴─────────────┬───────────────────┐
         ▼                   ▼                           ▼                   ▼
   Scalar Comparison    JSONB Document               Geospatial          Append-Only
  (=, <, >, BETWEEN)   or Array Overlap           Coordinates/Ranges    Time-Series (10M+)
         │                   │                           │                   │
         ▼                   ▼                           ▼                   ▼
    [ B-Tree ]            [ GIN ]                    [ GiST ]             [ BRIN ]
 (Balanced Tree)    (Inverted Index)           (Search Tree/PostGIS)  (Block Range Index)
```

### Detailed Index Characteristics

| Index Type | Strengths & Use Cases | Trade-offs & Limitations |
| :--- | :--- | :--- |
| **B-Tree** (Default) | Primary keys, foreign keys, unique constraints, range filters, `ORDER BY`, `LIKE 'prefix%'`. | Ineffective on arbitrary JSON containment or substring searches (`LIKE '%suffix'`). |
| **GIN** (Inverted) | JSONB document containment (`@>`), full-text search (`tsvector`), array overlap (`&&`). | Higher write amplification and slower updates than B-Tree; larger on-disk footprint. |
| **GiST** (Search Tree) | PostGIS spatial queries (`ST_DWithin`), geometric intersections, IP range overlap (`inet`). | Slower build times; larger storage size compared to B-Tree. |
| **BRIN** (Block Range) | Massive append-only tables (10M+ rows) strictly correlated with physical disk order (`created_at`). | Tiny footprint (1/1000th of B-Tree), but unsuitable for random insertions or un-ordered updates. |

---

## 2. The Golden Rule of Composite Indexes: Equality -> Range -> Sort

When designing multi-column composite indexes, column ordering is critical. A composite index on `(A, B, C)` can only be navigated while prefix columns have exact match criteria.

### The Standard Column Ordering Formula:
1. **Equality columns first:** Put all columns filtered with `=` at the beginning of the index.
2. **Range columns second:** Put columns filtered with `<`, `>`, `<=`, `>=`, `BETWEEN` next.
3. **Sort columns last:** Put `ORDER BY` columns after equality and range columns (matching direction `ASC`/`DESC`).

### Concrete Example:
```sql
-- Query:
SELECT id, amount, created_at 
FROM transactions 
WHERE organization_id = 'org_123'    -- Equality
  AND status = 'completed'           -- Equality
  AND amount > 500                   -- Range
ORDER BY created_at DESC             -- Sort
LIMIT 50;

-- Optimal Composite Index:
-- Formula: Equality (organization_id, status) -> Range (amount) -> Sort (created_at DESC)
CREATE INDEX CONCURRENTLY idx_tx_composite 
ON transactions (organization_id, status, amount, created_at DESC);
```

---

## 3. Covering & Partial Index Optimizations

### 1. Covering Indexes (`INCLUDE`)
Allow the engine to satisfy a query entirely from the index tree without fetching heap pages (an **Index-Only Scan**):
```sql
-- Index includes secondary payload columns in leaf nodes without bloating B-Tree navigation keys
CREATE INDEX CONCURRENTLY idx_users_org_covering 
ON users (organization_id, status) 
INCLUDE (email, display_name);
```

### 2. Partial Indexes (Filtered Indexing)
If 95% of rows are soft-deleted or archived, indexing the entire table wastes RAM and slows down writes. Index only the active working set:
```sql
-- Creates an index covering only unarchived, active accounts (90%+ smaller index footprint)
CREATE INDEX CONCURRENTLY idx_active_users 
ON users (email) 
WHERE deleted_at IS NULL AND status = 'active';
```

---

## 4. Reading `EXPLAIN (ANALYZE, BUFFERS)`

Always analyze query execution with `BUFFERS` enabled. Execution time alone is misleading due to OS-level page caching.

```sql
EXPLAIN (ANALYZE, BUFFERS, VERBOSE)
SELECT * FROM orders WHERE customer_id = 42 ORDER BY order_date DESC LIMIT 10;
```

### Key Execution Node Types:
1. **Index-Only Scan (Best):** All requested data found in index leaves; zero table heap pages read.
2. **Index Scan (Good):** Traverses B-Tree to find row IDs (`TID`), then fetches corresponding table rows.
3. **Bitmap Index Scan + Bitmap Heap Scan (Acceptable):** Finds row pointers in index, sorts them by physical disk location, and reads heap pages in sequential batch order.
4. **Seq Scan (Danger at Scale):** Scans every physical block of the table on disk. Acceptable only on tiny lookup tables (<100 rows).

### Red Flags to Audit in Query Plans:
- **`Rows Removed by Filter: 98450`:** Indicates the engine used an index to fetch rows, but then discarded 98k rows using heap filters. The index lacks a necessary column.
- **`Buffers: shared hit=12 read=450`:** `hit` means read from RAM buffer cache; `read` means read from physical disk. High `read` indicates cache misses and disk I/O bottlenecks.
- **Estimated Rows vs. Actual Rows mismatch (`rows=1` vs `actual rows=50000`):** Statistics in `pg_statistic` are stale. Run `ANALYZE <table>` to update query planner statistics.

---

## 5. Identifying Unused & Bloated Indexes

Unused indexes consume storage and degrade every `INSERT`, `UPDATE`, and `DELETE`. Audit indexes regularly:

```sql
-- Find unused indexes across user tables
SELECT 
  schemaname, 
  relname AS table_name, 
  indexrelname AS index_name, 
  idx_scan AS number_of_scans, 
  pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
FROM pg_stat_user_indexes 
WHERE idx_scan = 0 
  AND indisprimary = false 
  AND indisunique = false
ORDER BY pg_relation_size(indexrelid) DESC;
```
