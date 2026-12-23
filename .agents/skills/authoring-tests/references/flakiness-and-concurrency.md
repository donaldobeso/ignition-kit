# Flakiness Elimination & Concurrency Control

Flaky tests (tests that intermittently pass and fail without code changes) destroy developer trust in continuous integration and slow down delivery. Flakiness is almost never random; it stems from uncoordinated async timing, wall-clock coupling, or leaked state. This reference establishes the playbook for achieving 100% deterministic test execution.

---

## 1. The 4 Root Causes of Flakiness

```text
1. Wall-Clock Coupling   ──> Fails on timezone shifts, month-ends, or leap seconds.
2. Async Race Conditions ──> Asserts state before async tasks finish processing.
3. Leaked Shared State   ──> Test B passes when run alone, but fails when run after Test A.
4. Arbitrary Sleep Delays──> sleep(500) passes locally but fails under heavy CI CPU load.
```

---

## 2. Eliminating Wall-Clock Dependencies (Virtual Clocks)

Never rely on the system clock in tests involving expirations, intervals, token lifecycles, or scheduled jobs. Freeze or manipulate time virtually:

### TypeScript (`vitest`)
```typescript
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SessionManager } from './session';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

it('invalidates user session after 15 minutes of inactivity', () => {
  const session = new SessionManager();
  expect(session.isValid()).toBe(true);

  // Fast-forward virtual time instantaneously by 16 minutes
  vi.advanceTimersByTime(16 * 60 * 1000);

  expect(session.isValid()).toBe(false);
});
```

### Python (`time-machine` / `pytest`)
```python
import datetime
import pytest

def is_license_expired(expiry_date: datetime.date) -> bool:
    return datetime.date.today() > expiry_date

def test_license_expiration_at_boundary(time_machine) -> None:
    time_machine.move_to("2026-06-01")
    assert is_license_expired(datetime.date(2026, 5, 31)) is True
    assert is_license_expired(datetime.date(2026, 6, 2)) is False
```

---

## 3. Deterministic Async Synchronization (Replacing `sleep`)

Arbitrary sleep statements (`sleep(1000)`) are the primary driver of flaky CI pipelines. Replace sleep calls with **Polling Predicates** that evaluate continuously until a condition is met or a timeout expires:

### Zero-Dependency Polling Predicate (`waitFor`)
```typescript
export async function waitFor<T>(
  assertion: () => Promise<T> | T,
  options: { timeoutMs?: number; intervalMs?: number } = {}
): Promise<T> {
  const { timeoutMs = 2000, intervalMs = 25 } = options;
  const startTime = Date.now();
  let lastError: unknown;

  while (Date.now() - startTime < timeoutMs) {
    try {
      return await assertion();
    } catch (err) {
      lastError = err;
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
  }

  throw new Error(`waitFor timed out after ${timeoutMs}ms. Last error: ${lastError}`);
}

// Usage in tests:
it('processes async payment queue', async () => {
  dispatchPayment('order_123');
  await waitFor(async () => {
    const order = await getOrder('order_123');
    expect(order.status).toBe('COMPLETED');
  });
});
```

---

## 4. Database Isolation: Transaction Rollbacks

Sharing a persistent database across tests leads to order dependencies. Use **Transaction Rollbacks** so each test executes inside an isolated transaction that never commits to disk:

```python
# pytest database transaction fixture (SQLAlchemy / Raw SQL)
import pytest
from app.db import engine, Session

@pytest.fixture
def db_session():
    connection = engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()
```
*Benefits:* Tests run in microseconds, require zero post-test truncate/delete scripts, and safely execute in parallel without data collisions.

---

## 5. Polyglot Property-Based Invariant Testing

Example-based tests only verify inputs the developer envisioned. **Property-Based Testing** generates hundreds of pseudo-random inputs to discover edge cases (empty strings, Unicode nulls, integer overflows, NaN) with automated shrinking:

### TypeScript (`fast-check`)
```typescript
import { it, expect } from 'vitest';
import fc from 'fast-check';

it('satisfies round-trip symmetry for coordinate encoding', () => {
  fc.assert(
    fc.property(
      fc.record({ lat: fc.float({ min: -90, max: 90 }), lng: fc.float({ min: -180, max: 180 }) }),
      (coords) => {
        const encoded = encodeGeo(coords);
        const decoded = decodeGeo(encoded);
        expect(decoded.lat).toBeCloseTo(coords.lat, 4);
        expect(decoded.lng).toBeCloseTo(coords.lng, 4);
      }
    ),
    { numRuns: 100 }
  );
});
```

### Python (`hypothesis`)
```python
from hypothesis import given, strategies as st
from app.tax import calculate_vat

@given(st.decimals(min_value=0, max_value=1_000_000, places=2))
def test_vat_is_always_less_than_gross(gross_amount) -> None:
    vat, net = calculate_vat(gross_amount)
    assert round(net + vat, 2) == gross_amount
    assert vat >= 0
```

### Go (`testing/quick`)
```go
package codec_test

import (
	"bytes"
	"testing"
	"testing/quick"
)

func TestPacketRoundTripProperty(t *testing.T) {
	property := func(payload []byte) bool {
		encoded := EncodeFrame(payload)
		decoded, err := DecodeFrame(encoded)
		return err == nil && bytes.Equal(decoded, payload)
	}
	if err := quick.Check(property, &quick.Config{MaxCount: 100}); err != nil {
		t.Errorf("round-trip invariant failed: %v", err)
	}
}
```
*(Note: `testing/quick` is in the Go standard library (zero dependencies). Its package docs state it is frozen and not accepting new features, but it is not deprecated. For automatic minimization of failing cases and stateful/model-based tests, `pgregory.net/rapid` is a maintained, stdlib-only alternative.)*

### Rust (`proptest`)
```rust
use proptest::prelude::*;

proptest! {
    #[test]
    fn test_reverse_roundtrip(s in "\\PC*") {
        let rev: String = s.chars().rev().collect();
        let double_rev: String = rev.chars().rev().collect();
        prop_assert_eq!(s, double_rev);
    }
}
```

### Invariant Rules for Property Testing:
- **Idempotency:** `f(f(x)) == f(x)` (formatting, sanitization, parsing).
- **Round-Trip Symmetry:** `deserialize(serialize(x)) == x` (JSON, binary encoding, encryption).
- **Hard bounds:** `0 <= calculated_percentage <= 100`.
- **Reproducibility:** When a property test fails, record the generated seed (e.g. `seed=42891`) to reproduce the failure deterministically in CI.
