# Retry & Circuit Breaker Patterns

Zero-dependency resilience patterns to handle transient failures and prevent cascading outages in distributed systems.

---

## 1. Exponential Backoff with Full Jitter

Plain exponential backoff causes periodic spikes where many retrying clients synchronize (the "thundering herd" problem). Full Jitter randomizes the sleep interval across the entire backoff window:

```text
sleep = random(0, min(max_ms, base_ms * 2 ^ attempt))
```

### TypeScript Implementation:
```typescript
export async function retryWithJitter<T>(
  fn: () => Promise<T>,
  opts: { retries?: number; baseMs?: number; maxMs?: number } = {}
): Promise<T> {
  const { retries = 3, baseMs = 100, maxMs = 2000 } = opts;
  let attempt = 0;

  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (++attempt > retries) throw err;
      const ceiling = Math.min(maxMs, baseMs * 2 ** attempt);
      const jitter = Math.random() * ceiling;
      await new Promise((r) => setTimeout(r, jitter));
    }
  }
}
```

### Python Implementation:
```python
import time, random

def retry_with_jitter(fn, retries=3, base_ms=100, max_ms=2000):
    for attempt in range(retries + 1):
        try:
            return fn()
        except Exception as exc:
            if attempt == retries:
                raise exc
            ceiling = min(max_ms, base_ms * (2 ** attempt))
            sleep_sec = random.uniform(0, ceiling) / 1000.0
            time.sleep(sleep_sec)
```

### Go Implementation:
```go
package resilience

import (
    "context"
    "math/rand"
    "time"
)

func RetryWithJitter(ctx context.Context, retries int, base, max time.Duration, fn func() error) error {
    for attempt := 0; ; attempt++ {
        err := fn()
        if err == nil || attempt >= retries {
            return err
        }
        ceiling := min(max, base*(1<<attempt))
        jitter := time.Duration(rand.Int63n(int64(ceiling)))
        select {
        case <-time.After(jitter):
        case <-ctx.Done():
            return ctx.Err()
        }
    }
}
```

---

## 2. The 3-State Circuit Breaker Pattern

The Circuit Breaker prevents an application from repeatedly executing an operation that is failing, shielding downstream services from collapse:

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: Failure threshold exceeded
    Open --> HalfOpen: Cooldown timeout expired
    HalfOpen --> Closed: Probe request succeeds
    HalfOpen --> Open: Probe request fails
```

### Zero-Dependency TypeScript Circuit Breaker:
```typescript
export class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private failureCount = 0;
  private lastFailureTime = 0;

  constructor(
    private failureThreshold = 5,
    private cooldownMs = 10_000
  ) {}

  async execute<T>(action: () => Promise<T>): Promise<T> {
    const now = Date.now();
    if (this.state === 'OPEN') {
      if (now - this.lastFailureTime > this.cooldownMs) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('CircuitBreaker is OPEN: downstream unavailable');
      }
    }

    try {
      const result = await action();
      this.reset();
      return result;
    } catch (err) {
      this.failureCount++;
      this.lastFailureTime = now;
      if (this.failureCount >= this.failureThreshold || this.state === 'HALF_OPEN') {
        this.state = 'OPEN';
      }
      throw err;
    }
  }

  private reset() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }
}
```

> [!TIP]
> In production Go microservices, use [`sony/gobreaker/v2`](https://github.com/sony/gobreaker) for production-tested thread-safe circuit breaking with generics (`CircuitBreaker[T]`), rolling window bucket periods, and `IsExcluded` filters to prevent expected non-dependency errors (such as `context.Canceled`) from tripping the breaker.

---

## 3. Idempotency Warning

> [!CAUTION]
> **Never retry non-idempotent operations!**
> Retrying a `POST /charges` or `INSERT` without an idempotency key can duplicate payments or write duplicate rows. Only retry safe HTTP methods (`GET`, `PUT`, `DELETE`) or operations guarded by an explicit `Idempotency-Key` header or database transaction UUID.
