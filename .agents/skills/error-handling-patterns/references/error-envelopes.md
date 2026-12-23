# Standard Error Envelopes & Observability

Structured error schemas, RFC 9457 Problem Details, and safe logging practices across API boundaries.

---

## 1. RFC 9457 Problem Details Standard

When returning errors over HTTP/REST APIs, use the RFC 9457 standard JSON payload with HTTP header `Content-Type: application/problem+json`:

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json
```

```json
{
  "type": "https://api.example.com/errors/insufficient-funds",
  "title": "Insufficient Funds",
  "status": 422,
  "detail": "Your current balance is $12.50, but the transaction requested $25.00.",
  "instance": "/accounts/acc_123/transactions",
  "code": "INSUFFICIENT_FUNDS",
  "correlation_id": "req_8f1b2c3d4e5f",
  "timestamp": "2026-10-15T12:00:00Z",
  "invalid_params": [
    {
      "name": "amount",
      "reason": "Requested amount exceeds account available balance"
    }
  ]
}
```

---

## 2. Structured JSON Log Envelopes

Application logs should output machine-readable, single-line JSON with standardized fields:

### TypeScript Log Formatter:
```typescript
export interface LogEnvelope {
  level: 'info' | 'warn' | 'error';
  message: string;
  timestamp: string;
  correlation_id?: string;
  context?: {
    service: string;
    route?: string;
    user_id?: string;
    duration_ms?: number;
    error_name?: string;
    stack_trace?: string;
  };
}

export function formatErrorLog(err: Error, correlationId?: string): string {
  return JSON.stringify({
    level: 'error',
    message: err.message,
    timestamp: new Date().toISOString(),
    correlation_id: correlationId || 'none',
    context: {
      error_name: err.name,
      stack_trace: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    },
  });
}
```

### Python Log Formatter:
```python
import json, logging, datetime

def log_error_json(logger: logging.Logger, msg: str, exc: Exception, correlation_id: str = "none", **context):
    payload = {
        "level": "error",
        "message": msg,
        "error_type": type(exc).__name__,
        "error_detail": str(exc),
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "correlation_id": correlation_id,
        "context": context,
    }
    logger.error(json.dumps(payload))
```

### Process-Level Unhandled Rejection & Exception Traps (Node.js):
Always install process-level boundary handlers to prevent silent crashes and guarantee structured log emission before process exit:

```typescript
process.on('unhandledRejection', (reason: unknown) => {
  const err = reason instanceof Error ? reason : new Error(String(reason));
  console.error(formatErrorLog(err, 'process-unhandled-rejection'));
  process.exit(1); // Fail fast: internal invariants may be compromised
});

process.on('uncaughtException', (err: Error) => {
  console.error(formatErrorLog(err, 'process-uncaught-exception'));
  process.exit(1);
});
```

---

## 3. Safe Redaction Checklist

> [!CAUTION]
> **Data Leakage Hazard:** Raw exceptions often contain query parameters, headers, or connection strings containing secrets.

Before logging or emitting error envelopes:
1. **Redact Auth Headers:** Strip `Authorization: Bearer ...`, `Cookie: ...`, `X-Api-Key: ...`.
2. **Redact Database Credentials:** Sanitize connection URLs (`postgres://user:password@host...` -> `postgres://user:***@host...`).
3. **Separate User Messages from Diagnostic Logs:**
   - **Client/User Facing:** Generic, helpful, action-oriented (*"Payment authorization failed. Please check your billing details."*).
   - **Internal Log:** Detailed, contextualized, with correlation ID (*"Stripe API timeout on customer cus_992, idempotency key txn_881"*).
