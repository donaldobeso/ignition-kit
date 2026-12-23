# Idempotency & Keyset Pagination Architecture

In distributed architectures, networks fail and retries are inevitable. This reference establishes the production standard for safe request retries via the IETF `Idempotency-Key` specification and quadratic-resistant database pagination via keyset cursors.

---

## 1. The IETF Idempotency Specification

Based on IETF `draft-ietf-httpapi-idempotency-key-header`, any mutating endpoint (`POST`, `PATCH`) must support safe retries using the client-provided `Idempotency-Key` HTTP header.

### The 3-State Atomic State Machine

```text
Incoming Request [Idempotency-Key: "uuid"]
         │
         ▼
[Check Key Storage]
 ├── Found & State == COMPLETED  ──> Return Cached Status, Headers, & Body (200/201)
 ├── Found & State == IN_PROGRESS──> Return 409 Conflict ("Operation currently in progress")
 └── Key Not Found               ──> Atomically Insert (State = IN_PROGRESS)
                                            │
                                            ▼
                                     [Execute Business Logic]
                                            │
                                            ├── Success: Update State = COMPLETED + Store Response
                                            └── Fatal 5xx: Delete Key or Mark FAILED (Allow Retry)
```

### Request Fingerprinting (Payload Mismatch Defense)
A client must never reuse an existing `Idempotency-Key` with altered request parameters. Servers must compute a deterministic SHA-256 fingerprint:
```text
fingerprint = SHA256(HTTP_METHOD + "\n" + PATH + "\n" + RAW_REQUEST_BODY)
```
If an incoming key matches an existing record but the stored fingerprint differs, reject immediately:
```http
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/problem+json

{
  "type": "https://api.example.com/errors/idempotency-mismatch",
  "title": "Idempotency Key Reused with Different Payload",
  "status": 422,
  "detail": "The idempotency key 'uuid-123' was previously used with a different request payload."
}
```

---

## 2. Production Idempotency Implementation (TypeScript / SQL)

### Storage Schema (PostgreSQL / SQLite)
```sql
CREATE TABLE idempotency_keys (
  key VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  fingerprint VARCHAR(64) NOT NULL,
  state VARCHAR(20) NOT NULL CHECK (state IN ('IN_PROGRESS', 'COMPLETED', 'FAILED')),
  response_status INT,
  response_headers JSONB,
  response_body TEXT,
  locked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

CREATE INDEX idx_idempotency_lookup ON idempotency_keys(key, user_id);
```

### Native Request Handler Middleware
```typescript
import { createHash } from 'node:crypto';

export async function handleIdempotentRequest(
  req: { method: string; path: string; body: string; headers: Record<string, string> },
  db: any,
  handler: () => Promise<{ status: number; body: any }>
) {
  const key = req.headers['idempotency-key'];
  if (!key) return await handler();

  const fingerprint = createHash('sha256')
    .update(`${req.method}\n${req.path}\n${req.body}`)
    .digest('hex');

  // Attempt atomic lock insertion
  const lockAcquired = await db.query(
    `INSERT INTO idempotency_keys (key, user_id, fingerprint, state, expires_at)
     VALUES ($1, $2, $3, 'IN_PROGRESS', NOW() + INTERVAL '24 hours')
     ON CONFLICT (key) DO NOTHING RETURNING key`,
    [key, req.headers['user-id'], fingerprint]
  );

  if (!lockAcquired.rows.length) {
    // Key exists: check fingerprint and status
    const existing = await db.query(
      `SELECT state, fingerprint, response_status, response_body 
       FROM idempotency_keys WHERE key = $1 AND expires_at > NOW()`,
      [key]
    );

    if (!existing.rows.length) {
      return { status: 409, body: { error: "Idempotency key expired or pending cleanup." } };
    }

    const record = existing.rows[0];
    if (record.fingerprint !== fingerprint) {
      return {
        status: 422,
        body: { error: "Idempotency key reused with different request payload." }
      };
    }

    if (record.state === 'IN_PROGRESS') {
      return {
        status: 409,
        body: { error: "Request with this idempotency key is currently processing. Retry shortly." }
      };
    }

    return { status: record.response_status, body: JSON.parse(record.response_body) };
  }

  try {
    const result = await handler();
    await db.query(
      `UPDATE idempotency_keys 
       SET state = 'COMPLETED', response_status = $1, response_body = $2 
       WHERE key = $3`,
      [result.status, JSON.stringify(result.body), key]
    );
    return result;
  } catch (err) {
    await db.query(`DELETE FROM idempotency_keys WHERE key = $1`, [key]);
    throw err;
  }
}
```

---

## 3. Keyset / Cursor-Based Pagination

Never use `OFFSET` on datasets exceeding 1,000 rows. In PostgreSQL and MySQL, `OFFSET 50000` scans and discards 50,000 rows before returning the next 20, causing quadratic degradation.

### Keyset Parameter Standards (Stripe Model)
- `limit`: Number of items requested (default 20, max 100).
- `starting_after`: An opaque cursor or object ID. Returns items created *after* this cursor.
- `ending_before`: Returns items created *before* this cursor (for reverse pagination).

### Keyset SQL Query Pattern
```sql
-- Fetch page of orders starting after order 'ord_100'
SELECT id, customer_id, amount, created_at
FROM orders
WHERE created_at < (SELECT created_at FROM orders WHERE id = $1)
   OR (created_at = (SELECT created_at FROM orders WHERE id = $1) AND id < $1)
ORDER BY created_at DESC, id DESC
LIMIT $2 + 1; -- Query 1 extra row to calculate 'has_more'
```

### Standard Response Envelope
```json
{
  "object": "list",
  "data": [
    { "id": "ord_105", "amount": 2500, "created_at": "2026-10-15T12:00:00Z" },
    { "id": "ord_104", "amount": 1800, "created_at": "2026-10-15T11:45:00Z" }
  ],
  "has_more": true,
  "next_cursor": "ord_104"
}
```
If `has_more` is `false`, the client knows it has reached the end of the collection without requesting an empty page.
