---
name: authoring-tests
description: Authors resilient, deterministic unit, integration, and property-based test suites across TypeScript, Python, Go, and Rust. Use when creating tests, structuring test pyramids, isolating database state, eliminating flaky tests, or mocking external I/O boundaries.
---

# Authoring Tests

Authors deterministic, fast, and maintainable test suites across polyglot ecosystems. Enforces behavior-driven assertions, table-driven test matrices, property-based invariant verification, strict boundary mocking, zero cross-test state leakage, and deterministic concurrency control.

## When to Use This Skill
- Writing unit, integration, or property-based tests for new or existing features.
- Consolidating edge case permutations into table-driven test matrices.
- Defining fuzzing invariants and property tests with automated shrinking.
- Designing test doubles (stubs, spies, mocks, fakes) at clean architectural boundaries.
- Diagnosing and eliminating flaky, non-deterministic, or race-prone tests.
- Structuring test fixtures, database rollbacks, and virtual time environments.

## Workflow

Every step has a checkable binary completion criterion. Do not advance until the criterion is met.

- [ ] **Step 1: Calibrate Test Scope & Layer** — Identify the target layer on the test pyramid (Unit, Integration, E2E).  
  *Completion Criterion:* Test layer decided; unit tests target pure functions/invariants, integration tests target I/O boundaries.
- [ ] **Step 2: Follow TDD Red-Green-Refactor Rhythm** — Write the failing assertion before the implementation.  
  *Completion Criterion:* Test run confirms failure with expected message (`FAIL`), then passes with minimal code (`PASS`).
- [ ] **Step 3: Parameterize Boundary Edge Cases** — Consolidate domain permutations into table-driven matrices ([mocking-and-boundaries.md](references/mocking-and-boundaries.md)) or property generators ([flakiness-and-concurrency.md](references/flakiness-and-concurrency.md)).  
  *Completion Criterion:* Repetitive test cases parameterized; invariant properties verified across randomized input domains.
- [ ] **Step 4: Enforce Deterministic Isolation** — Reset global state, isolate database transactions, and randomize seeds.  
  *Completion Criterion:* Tests execute in random order with identical pass rates; zero state leaks to subsequent tests.
- [ ] **Step 5: Mock Only at Architectural Boundaries** — Limit test doubles to network, clock, and filesystem boundaries per [mocking-and-boundaries.md](references/mocking-and-boundaries.md).  
  *Completion Criterion:* Zero mocks of internal private methods or pure domain entities; all mocks adhere to public interfaces.
- [ ] **Step 6: Eliminate Concurrency & Timing Hazards** — Replace arbitrary `sleep()` calls with fake timers, polling assertions, and transaction rollbacks per [flakiness-and-concurrency.md](references/flakiness-and-concurrency.md).  
  *Completion Criterion:* Zero `sleep()` or `setTimeout()` waits; async tests use deterministic `waitFor` or virtual clocks.

---

## Instructions

### 1. The 3-Layer Testing Pyramid
Calibrate test distribution to optimize speed and confidence:
1. **Unit Tests (~70%):** Test pure business logic, calculations, state machines, and edge cases in memory. Execution speed: < 5ms per test. Zero external I/O.
2. **Integration Tests (~20%):** Test module collaborations across real boundaries: database queries (isolated via transaction rollbacks), HTTP handler pipelines, and serializer contracts.
3. **End-to-End / Journey Tests (~10%):** Test critical user journeys through the public API or browser interface. Kept lean to prevent maintenance churn.

### 2. The AAA (Arrange-Act-Assert) Invariant
Every test block must follow three visually distinct phases separated by empty lines:
```typescript
// Arrange: Set up preconditions and inputs
const user = createTestUser({ role: 'admin' });
const order = createTestOrder({ status: 'pending', total: 100 });

// Act: Execute the single operation under test
const result = transitionOrderStatus(order.id, 'processing', user);

// Assert: Verify observable behavior and state changes
expect(result.ok).toBe(true);
expect(result.order.status).toBe('processing');
```

### 3. Table-Driven & Property-Based Testing Invariants
- **Table-Driven Testing:** Consolidate equivalence partitions, null checks, and boundary permutations into declarative data tables rather than duplicating identical test functions. Each case specifies clear inputs and expected outputs.
- **Property-Based Invariant Testing:** For parsers, serializers, cryptographic operations, and state machines, assert universal invariants (e.g., `deserialize(serialize(x)) === x` or `balance >= 0`) over hundreds of randomized inputs with automated failure shrinking (`fast-check`, `hypothesis`, `proptest`).

### 4. Universal Test Smells & Anti-Goals
A test suite degrades when any of the following anti-patterns emerge:
- **Testing Implementation Details:** Asserting that private helper `_calculateTax()` was called 3 times instead of asserting the final invoice total. Refactoring internal code should never break tests if external behavior is unchanged.
- **Shared Mutable State:** Reusing shared database records or in-memory arrays across test runs. If Test B fails because Test A didn't clean up, the suite is broken.
- **Sleep-Based Synchronization:** Using `sleep(1000)` waiting for an asynchronous event. Use condition polling with a deadline or virtual timer ticks.
- **Excessive Mocking:** Mocking so many internal dependencies that the test only proves you mocked the code, not that the code works.

### 5. Test Engineering Red Flags

| Red Flag Pattern | Why It Fails | Mandatory Architecture Rule |
| :--- | :--- | :--- |
| `await sleep(2000)` | Causes flaky CI runs when machines are under load. | Use `waitFor(() => ...)` or virtual fake timers. |
| `mock(UserService.prototype._internalHash)` | Couples test to private implementation details. | Mock only external boundaries (HTTP, DB, Clock). |
| 10 cloned test functions for boundary values | Bloats test files and obscures distinct edge cases. | Use table-driven matrices (`it.each`, `@pytest.mark.parametrize`, `t.Run`). |
| Complex parser tested only on 1 happy path | Misses extreme boundary cases (Unicode, overflows). | Use property-based testing (`fast-check`, `hypothesis`, `proptest`). |
| Tests must run in order | Tests leak state and break under parallel execution. | Enforce per-test transaction rollbacks and unique IDs. |
| `assert.isTrue(result)` without error message | Fails silently without debugging context. | Use descriptive assertions (`assert.equal(val, exp, "Reason")`). |
| Massive JSON snapshot test | Fails on whitespace or timestamp changes; devs auto-update. | Assert specific semantic fields instead of raw dumps. |

---

## References

For concrete implementation guides and polyglot templates, consult:
- [mocking-and-boundaries.md](references/mocking-and-boundaries.md) — Test double taxonomy (stubs/fakes/mocks), I/O boundaries, and polyglot table-driven examples (TypeScript, Python, Go, Rust).
- [flakiness-and-concurrency.md](references/flakiness-and-concurrency.md) — Fake timers, race condition elimination, database transaction rollbacks, and polyglot property-based testing templates.
