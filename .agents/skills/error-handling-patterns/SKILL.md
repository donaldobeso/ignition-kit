---
name: error-handling-patterns
description: Provides robust error handling patterns across languages including exceptions, Result types, error propagation, and graceful degradation to build resilient applications. Use when implementing error handling, designing APIs, or improving application reliability.
---

# Error Handling Patterns

Build resilient, fault-tolerant applications with clean error classification, zero-dependency Result types, jittered retries, and observable error envelopes.

## When to use this skill
- Implementing error handling in features across TypeScript, Python, Go, or Rust.
- Designing error-resilient APIs and background services.
- Deciding between throwing exceptions vs. returning explicit Result types.
- Implementing retries, exponential backoff, and circuit breakers.
- Structuring logs and standardizing API error responses (RFC 9457).

---

## Workflow

Copy and track progress with this checklist:

- [ ] **Step 1: Map the Error Surface** — Identify all network, I/O, validation, and parsing failure points.
- [ ] **Step 2: Classify Recoverable vs. Unrecoverable**:
  - *Recoverable:* Network timeouts, invalid user input, rate limits -> Handle, inform, or retry.
  - *Unrecoverable:* Corrupted invariants, out of memory, programmer bugs -> Fail fast, log, and alert.
- [ ] **Step 3: Choose Error Paradigm** — Read [result-types.md](references/result-types.md) to implement explicit domain errors:
  - *Exceptions:* For unexpected failures that disrupt normal control flow.
  - *Result Types:* For domain errors expected as part of normal business logic.
- [ ] **Step 4: Apply Resilience Patterns** — Read [retry-circuit-breaker.md](references/retry-circuit-breaker.md):
  - Apply exponential backoff with full jitter for idempotent operations.
  - Apply a circuit breaker to shield failing downstream dependencies.
- [ ] **Step 5: Enforce Observability & Redaction** — Read [error-envelopes.md](references/error-envelopes.md):
  - Include correlation IDs and structured RFC 9457 JSON envelopes. Redact credentials and PII.

---

## Instructions

### 1. Error Handling Philosophies & Classification

| Approach | Best For | Behavior |
| :--- | :--- | :--- |
| **Result Types (`Ok` / `Err`)** | Expected domain errors, validations, I/O | Explicit, typed; forces caller to handle before access. |
| **Exceptions (`try-catch`)** | Unexpected edge conditions, catastrophic failures | Disrupts control flow; unwinds stack to nearest handler. |
| **Multi-Value (`val, err`)** | Idiomatic Go workflows | Explicit check at call-site (`if err != nil`). |
| **Panics / Crashes** | Invariant violations, corrupted internal state | Fail-fast; terminates process cleanly to avoid corruption. |

### 2. Choosing the Right Pattern
- **Domain Validations & Business Rules:** Use **Result Types**. Never throw exceptions for expected invalid input.
- **Network & Third-Party APIs:** Use **Result Types + Retry with Full Jitter**.
- **Downstream Service Outages:** Wrap client in a **Circuit Breaker** (Closed -> Open -> Half-Open).
- **API Boundaries:** Map internal errors to standardized **RFC 9457 Problem Details**.

### 3. Error Handling Red Flags

| Agent Rationalization | Reality & Binding Rule |
| :--- | :--- |
| *"I'll throw a generic Error; the caller can parse the message."* | String-matching error messages is fragile. Use typed Result errors, custom error classes, or sentinel errors. |
| *"I'll retry this failed POST request automatically."* | Retrying non-idempotent operations without an idempotency key causes duplicate payments or mutations. |
| *"I'll swallow the exception with an empty catch so the app doesn't crash."* | Silent failures hide bugs and cause corrupted state. Log with correlation ID, return an Err, or fail fast. |
| *"I'll import a heavy monad library for Result types."* | Native Result types take < 15 lines of code. Keep dependencies at zero for basic error primitives. |

---

## Resources & Polyglot Reference Guides

- **[Polyglot Result Types](references/result-types.md):** Zero-dependency Result types and error propagation for TypeScript, Python, Go, and Rust.
- **[Retry & Circuit Breaker Guide](references/retry-circuit-breaker.md):** Full Jitter exponential backoff algorithms and 3-state circuit breaker state machine.
- **[Standard Error Envelopes](references/error-envelopes.md):** RFC 9457 Problem Details schema, structured JSON logging, and security redaction checklist.
