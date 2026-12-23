# Zero-Downtime Migration Playbook (Expand-and-Contract)

This playbook establishes the multi-phase Expand-and-Contract architecture for breaking database schema changes across PostgreSQL, MySQL, and SQLite. Scouted and codified from `stripe/pg-schema-diff`, `xataio/pgroll`, and `fabianlindfors/reshape`.

---

## 1. The Expand-and-Contract Lifecycle

Never execute breaking schema changes (renaming columns, changing data types, dropping columns, splitting tables) in a single deployment. Every breaking change must follow 5 distinct phases across multiple application releases:

```text
[ Phase 1: EXPAND ] ────────► Add new column/table alongside existing schema (nullable/non-blocking).
        │
[ Phase 2: DUAL-WRITE ] ────► Application writes to BOTH old and new fields; reads from old.
        │
[ Phase 3: BACKFILL ] ──────► Background task backfills historical rows in small, throttled batches.
        │
[ Phase 4: CUTOVER ] ───────► Application switches reads to new field; verifies data integrity.
        │
[ Phase 5: CONTRACT ] ──────► Drop old column references in code, then DROP old database column.
```

---

## 2. Walkthrough: Renaming or Transforming a Column

*Scenario:* Changing `users.name` (string) to `users.full_name` (or splitting into first/last name).

### Phase 1: Expand (Database Migration 1)
Add the new column as nullable without locks:
```sql
SET lock_timeout = '2s';
ALTER TABLE users ADD COLUMN full_name text;
```

### Phase 2: Dual-Write (Application Release 1)
Deploy application code that reads from `name` but writes to both `name` and `full_name`:
```typescript
// Dual-write in repository layer
await db.users.update({
  where: { id: userId },
  data: {
    name: inputName,
    full_name: inputName, // Keep both in sync for new/updated records
  },
});
```

### Phase 3: Backfill Historical Data (Background Script)
Backfill legacy rows where `full_name IS NULL`. Never backfill in a single massive query. Use key-based pagination and throttling:
```sql
-- PostgreSQL / MySQL safe batched backfill loop
DO $$
DECLARE
  rows_updated int := 0;
  last_id bigint := 0;
BEGIN
  LOOP
    WITH batch AS (
      SELECT id, name FROM users
      WHERE id > last_id AND full_name IS NULL
      ORDER BY id ASC
      LIMIT 1000
    )
    UPDATE users u
    SET full_name = batch.name
    FROM batch
    WHERE u.id = batch.id;

    GET DIAGNOSTICS rows_updated = ROW_COUNT;
    EXIT WHEN rows_updated = 0;

    -- Update cursor and pause 100ms to allow replication and vacuuming
    SELECT max(id) INTO last_id FROM (SELECT id FROM users WHERE id > last_id ORDER BY id ASC LIMIT 1000) sub;
    PERFORM pg_sleep(0.1);
  END LOOP;
END $$;
```

### Phase 4: Cutover (Application Release 2)
1. Verify 100% of rows have `full_name` populated.
2. Add online `NOT NULL` check constraint to `full_name` (using Stripe online pattern).
3. Deploy application reading exclusively from `full_name` and writing only to `full_name`.

### Phase 5: Contract (Application Release 3 + Database Migration 2)
1. Verify no queries touch `name`.
2. Drop the old column:
```sql
SET lock_timeout = '2s';
ALTER TABLE users DROP COLUMN name;
```

---

## 3. Polyglot Tooling Patterns

### TypeScript: Prisma & Drizzle

#### Prisma Hazards & Safe Patterns
- **Hazard:** Prisma's default `prisma migrate dev` or `deploy` creates non-concurrent indexes and wraps everything in a single transaction.
- **Safe Solution:** Use `@map` for naming alignment, and manual custom migration files with `CREATE INDEX CONCURRENTLY`:
```prisma
// schema.prisma: Decouple database column from application property
model User {
  id       BigInt @id @default(autoincrement())
  fullName String @map("full_name") // DB column is full_name, TS code uses fullName
}
```

#### Drizzle ORM
```typescript
// db/migrations/0002_safe_index.ts
import { sql } from 'drizzle-orm';
import { pgTable } from 'drizzle-orm/pg-core';

export async function up(db: any) {
  // Execute outside transaction block for CONCURRENTLY
  await db.execute(sql`CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_email ON users (email);`);
}
```

### Python: Alembic (SQLAlchemy)

Alembic supports non-transactional DDL via `autocommit_block()`:
```python
# alembic/versions/xxxx_concurrent_index.py
from alembic import op

def upgrade():
    # Must exit transaction block to run CREATE INDEX CONCURRENTLY
    with op.get_context().autocommit_block():
        op.execute("SET lock_timeout = '2s'")
        op.create_index(
            'idx_users_email',
            'users',
            ['email'],
            postgresql_concurrently=True
        )

def downgrade():
    with op.get_context().autocommit_block():
        op.drop_index('idx_users_email', table_name='users', postgresql_concurrently=True)
```

### Go: `golang-migrate` & SQLC

In `golang-migrate`, use annotations to disable the implicit transaction wrapper when running concurrent DDL:
```sql
-- 000001_add_concurrent_index.up.sql
-- Disable transactional DDL for this migration
-- migrate:disable-transaction

SET lock_timeout = '2s';
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_customer ON orders (customer_id);

-- 000001_add_concurrent_index.down.sql
-- migrate:disable-transaction

DROP INDEX CONCURRENTLY IF EXISTS idx_orders_customer;
```

### Rust: `sqlx` Migrations

By default, `sqlx migrate` wraps each file in `BEGIN...COMMIT`. Set `no_tx = true` in the migration header:
```sql
-- migrations/20261016_add_users_index.sql
-- no-transaction

SET lock_timeout = '2s';
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_audit_created ON audit_logs (created_at);
```

---

## 4. Rollback & Fault-Tolerant Abort Protocols

1. **Pre-Deployment Rollback Plan:** Never execute a migration without a validated `down` migration or documented compensation script.
2. **Aborting an In-Flight Migration:** If an expand migration fails (e.g. lock timeout triggered), no rollback is needed because the operation failed cleanly before holding the table.
3. **Invalid Index Recovery:** If `CREATE INDEX CONCURRENTLY` fails or is cancelled, PostgreSQL leaves behind an `INVALID` index that consumes space. Always inspect and drop before retrying:
   ```sql
   -- Find invalid indexes
   SELECT schemaname, relname, indexrelname 
   FROM pg_stat_user_indexes 
   JOIN pg_index ON pg_index.indexrelid = pg_stat_user_indexes.indexrelid 
   WHERE indisvalid = false;

   -- Clean up invalid index
   DROP INDEX CONCURRENTLY IF EXISTS idx_users_email;
   ```
