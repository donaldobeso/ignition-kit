# Database Lock Safety & Hazard Checklist

This guide documents blocking DDL hazards, lock hierarchy mechanics, and safe zero-downtime remediation patterns across PostgreSQL, MySQL, and SQLite. Codified from `ankane/strong_migrations`, `stripe/pg-schema-diff`, and `timgit/pg-boss`.

---

## 1. The Lock Queue Starvation Hazard

In relational engines (PostgreSQL and MySQL), DDL operations like `ALTER TABLE` require exclusive table locks (`ACCESS EXCLUSIVE` in PostgreSQL, exclusive Metadata Lock in MySQL).

### The Mechanism of an Outage:
1. Application runs a slow read query `Q1` (e.g., 30-second analytics query).
2. Migration runs `ALTER TABLE users ADD COLUMN age int;` requesting an `ACCESS EXCLUSIVE` lock.
3. The engine waits for `Q1` to finish before granting the lock.
4. **The Queue Trap:** Any new incoming read or write query (`Q2`, `Q3`, `Q4`) on `users` queues *behind* the `ALTER TABLE` request.
5. All database connection pools saturate within seconds, taking down the entire application.

```text
[ Slow Query Q1 (Running) ] 
       ▲
[ ALTER TABLE (Waiting for Exclusive Lock) ] 
       ▲
[ Incoming Reads & Writes Q2, Q3, Q4... (BLOCKED IN QUEUE) ] 
       ▼
Database Connection Pool Exhaustion -> Application 504 Gateway Timeout Outage
```

---

## 2. The Universal Defense: Strict Lock Timeouts

Never run DDL without setting an explicit, aggressive `lock_timeout`. If the lock cannot be acquired within the timeout window, the migration fails immediately, releasing the queue and protecting active traffic.

### PostgreSQL:
```sql
-- Abort DDL if lock cannot be acquired within 2 seconds
SET lock_timeout = '2s';

-- Allow long-running concurrent index builds or validations once lock is held
SET statement_timeout = '1h';
```

### MySQL:
```sql
-- Abort if metadata lock wait exceeds 5 seconds
SET SESSION lock_wait_timeout = 5;
```

---

## 3. PostgreSQL Hazard Catalog & Safe Remediation

### Hazard 1: Adding an Index Non-Concurrently
- **Hazard:** `CREATE INDEX` acquires a `SHARE` lock, blocking all concurrent `INSERT`, `UPDATE`, and `DELETE` queries for the entire duration of the table scan.
- **Safe Recipe:** Use `CREATE INDEX CONCURRENTLY`. Run outside a transaction block.
```sql
CREATE INDEX CONCURRENTLY idx_users_email ON users (email);
```

### Hazard 2: Adding a Foreign Key Constraint
- **Hazard:** `ALTER TABLE ... ADD CONSTRAINT ... FOREIGN KEY` scans the entire table under `SHARE ROW EXCLUSIVE` lock to validate historical rows.
- **Safe Recipe (2-Phase Validation):**
```sql
-- Phase 1: Acquire brief lock to register constraint without table scan
SET lock_timeout = '2s';
ALTER TABLE orders 
  ADD CONSTRAINT fk_orders_user_id 
  FOREIGN KEY (user_id) REFERENCES users(id) 
  NOT VALID;

-- Phase 2: Validate existing rows with SHARE UPDATE EXCLUSIVE (allows concurrent reads/writes)
ALTER TABLE orders VALIDATE CONSTRAINT fk_orders_user_id;
```

### Hazard 3: Adding a Check Constraint
- **Hazard:** Scanning existing rows under an exclusive table lock blocks active traffic.
- **Safe Recipe:**
```sql
-- Phase 1: Add constraint as NOT VALID (instantaneous lock)
SET lock_timeout = '2s';
ALTER TABLE products 
  ADD CONSTRAINT check_positive_price 
  CHECK (price >= 0) 
  NOT VALID;

-- Phase 2: Validate existing rows concurrently
ALTER TABLE products VALIDATE CONSTRAINT check_positive_price;
```

### Hazard 4: Setting `NOT NULL` on an Existing Column
- **Hazard:** `ALTER TABLE users ALTER COLUMN email SET NOT NULL` scans the entire table under an `ACCESS EXCLUSIVE` lock.
- **Safe Recipe (Stripe Online Pattern):**
```sql
-- Step 1: Add NOT VALID check constraint (instant)
SET lock_timeout = '2s';
ALTER TABLE users ADD CONSTRAINT check_email_not_null CHECK (email IS NOT NULL) NOT VALID;

-- Step 2: Validate check constraint concurrently
ALTER TABLE users VALIDATE CONSTRAINT check_email_not_null;

-- Step 3: Set NOT NULL (Postgres 12+ validates in microseconds via the valid constraint)
SET lock_timeout = '2s';
ALTER TABLE users ALTER COLUMN email SET NOT NULL;

-- Step 4: Clean up temporary constraint
ALTER TABLE users DROP CONSTRAINT check_email_not_null;
```

### Hazard 5: Adding a Column with a Default Value
- **Postgres 11+:** Static defaults (`DEFAULT 'active'`) are instant and safe (stored in system catalogs; zero table rewrite).
- **Hazard:** Volatile defaults like `DEFAULT clock_timestamp()` rewrite every row on disk under an exclusive lock.
- **Safe Recipe:** Add column without default or with static value; backfill volatile values in batched chunks.

### Hazard 6: Unbatched Data Backfills
- **Hazard:** `UPDATE users SET status = 'active' WHERE status IS NULL;` running on 500k+ rows locks all matched rows, generates massive WAL volume, bloats memory, and starves replication.
- **Safe Recipe:** Batch updates in small chunks (500–1000 rows) with small sleep pauses between batches.

---

## 4. Row-Level Concurrency, Queue Locking & Advisory Locks (PostgreSQL)

High-concurrency systems (job queues, inventory reserves, payment settlement) require precision row-level and transaction-level locking:

### 1. Lock-Free Job Queues (`FOR UPDATE SKIP LOCKED`)
When concurrent workers claim tasks, avoid row lock contention and deadlocks:
```sql
WITH next_job AS (
  SELECT id 
  FROM jobs 
  WHERE state = 'queued' 
    AND run_at <= NOW()
  ORDER BY priority DESC, id ASC 
  LIMIT 1 
  FOR UPDATE OF jobs SKIP LOCKED
)
UPDATE jobs j
SET state = 'processing', locked_at = NOW(), worker_id = :worker_id
FROM next_job
WHERE j.id = next_job.id
RETURNING j.*;
```
*Rule:* Always specify `FOR UPDATE OF <alias>` in CTEs and joins so Postgres only locks the target row and skips foreign join rows.

### 2. `NOWAIT` for Fail-Fast Maintenance
When dropping partition tables or truncating historical partitions, prevent lock queue starvation:
```sql
-- If another query is reading this partition, fail immediately instead of queuing
LOCK TABLE jobs_2026_09 IN ACCESS EXCLUSIVE MODE NOWAIT;
DROP TABLE jobs_2026_09;
```

### 3. Deterministic Lock Ordering (Eliminating Deadlock `40P01`)
When multiple concurrent transactions update multiple rows (e.g., bank transfers between two accounts), sort rows deterministically before locking:
```sql
-- Always lock accounts in deterministic primary key order
SELECT id, balance 
FROM accounts 
WHERE id IN (:from_id, :to_id) 
ORDER BY id ASC 
FOR NO KEY UPDATE;
```

### 4. Transaction-Scoped Advisory Locks
Coordinate single-writer tasks (migrations, cron leaders) without table-level row locks:
```sql
-- Returns true if lock acquired; releases automatically at transaction commit/rollback
SELECT pg_try_advisory_xact_lock(('x' || substr(md5('cron_leader_election'), 1, 16))::bit(64)::bigint);
```

### 5. Optimistic Concurrency `version` Guards (CAS Without Row Locks)
When conflicts are rare or state spans user think-time (e.g., checkout forms, inventory edits), avoid holding long database transactions with `FOR UPDATE`. Instead, use a monotonic integer `version` column for atomic Compare-And-Swap (CAS):
```sql
UPDATE accounts
SET balance = balance - :amount,
    version = version + 1,
    updated_at = NOW()
WHERE id = :account_id
  AND version = :expected_version
  AND balance >= :amount;
```
*Rule:* Check the affected row count (`rowCount === 1`). If `rowCount === 0`, a concurrent modification occurred (or insufficient funds)—abort and prompt a retry or refresh (`409 Conflict`).

---

## 5. MySQL (InnoDB) Specific Hazards

### 1. Online DDL Algorithms
Always explicitly declare the algorithm and lock level to prevent fallback to `COPY`:
```sql
ALTER TABLE orders 
  ADD INDEX idx_created_at (created_at), 
  ALGORITHM=INPLACE, 
  LOCK=NONE;
```
- **`ALGORITHM=INSTANT` (MySQL 8.0+):** Modifies metadata only.
- **`ALGORITHM=INPLACE`:** Rebuilds index/table without blocking DML.
- **`ALGORITHM=COPY` (HAZARD):** Freezes all writes while creating a full shadow table. Never permit in production.

### 2. Foreign Key Checks
Adding a foreign key in MySQL requires `LOCK=SHARED` (blocks writes). Run during maintenance windows or use external migration tools like `gh-ost`.

---

## 6. SQLite Specific Hazards

SQLite uses database-level locks and a single-writer architecture.

### 1. Concurrency Bottleneck
- In default rollback journal mode, a writer blocks all readers and other writers (`SQLITE_BUSY`).
- **Safe Production Setting:** Always enable Write-Ahead Logging (WAL):
  ```sql
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  ```

### 2. Table Rebuild Pattern
Use the standard 12-step atomic table rewrite for schema modifications:
```sql
PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

CREATE TABLE new_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO new_users (id, email, created_at)
SELECT id, email, created_at FROM users;

DROP TABLE users;
ALTER TABLE new_users RENAME TO users;
CREATE INDEX idx_users_email ON users(email);

COMMIT;
PRAGMA foreign_key_check;
PRAGMA foreign_keys = ON;
```
