# Polyglot Result Types & Error Propagation

Idiomatic, zero-dependency patterns for representing operations that can fail without throwing exceptions.

## 1. TypeScript & JavaScript

A lightweight discriminated union with zero external dependencies (<15 lines):
```typescript
export type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export const Ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const Err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export async function wrapResult<T>(promise: Promise<T>): Promise<Result<T, Error>> {
  try {
    const value = await promise;
    return Ok(value);
  } catch (err) {
    return Err(err instanceof Error ? err : new Error(String(err)));
  }
}
```

### Usage (Control-Flow Narrowing):
```typescript
const result = await wrapResult(fetchUserData(userId));
if (!result.ok) {
  console.error("Failed to fetch user:", result.error.message);
  return;
}
console.log("User:", result.value.name); // Fully typed
```

## 2. Python

Zero-dependency Result dataclass or tuple pattern (<15 lines):
```python
from typing import TypeVar, Generic, Union, Optional
from dataclasses import dataclass

T = TypeVar("T")
E = TypeVar("E", bound=Exception)

@dataclass(frozen=True)
class Ok(Generic[T]):
    value: T
    ok: bool = True

@dataclass(frozen=True)
class Err(Generic[E]):
    error: E
    ok: bool = False

Result = Union[Ok[T], Err[E]]

def safe_run(fn, *args, **kwargs) -> Result:
    try:
        return Ok(fn(*args, **kwargs))
    except Exception as exc:
        return Err(exc)
```

### Usage:
```python
res = safe_run(parse_payload, raw_data)
if not res.ok:
    logger.error("Parse failed: %s", res.error)
    return
process(res.value)
```

### Idiomatic Exception Chaining (PEP 3134):
When using exceptions instead of Result types, always preserve the root cause:
```python
try:
    data = fetch_remote_resource()
except ConnectionError as exc:
    # Explicit chaining preserves the original traceback context
    raise ServiceUnavailableError("Upstream service unreachable") from exc
```

### Context Managers for Error & Resource Boundaries:
Use `@contextmanager` to guarantee cleanup and translate low-level errors into domain exceptions:
```python
from contextlib import contextmanager

@contextmanager
def safe_transaction(db_session):
    try:
        yield db_session
        db_session.commit()
    except Exception as exc:
        db_session.rollback()
        raise DatabaseTransactionError("Transaction failed; rolled back") from exc
```

### Multi-Exception Handling (Python 3.11+ PEP 654):
When executing concurrent tasks (e.g., `asyncio.TaskGroup`), catch specific exception types across groups using `except*` without losing unhandled sibling exceptions:
```python
import asyncio

async def fetch_all(urls):
    try:
        async with asyncio.TaskGroup() as tg:
            for url in urls:
                tg.create_task(fetch_url(url))
    except* ConnectionError as eg:
        # Handles only connection errors; other exceptions continue bubbling
        logger.warning("Connection failures in group: %s", eg.exceptions)
    except* ValueError as eg:
        logger.error("Data validation failures: %s", eg.exceptions)
```

## 3. Go

In Go, errors are values returned explicitly as the last return parameter:
```go
package main

import (
    "errors"
    "fmt"
)

// Define sentinel errors
var ErrNotFound = errors.New("resource not found")
var ErrUnauthorized = errors.New("unauthorized action")

func FetchUser(id string) (*User, error) {
    user, err := db.Find(id)
    if err != nil {
        if errors.Is(err, db.ErrNoRows) {
            return nil, fmt.Errorf("user %s: %w", id, ErrNotFound)
        }
        return nil, fmt.Errorf("database query failed: %w", err)
    }
    return user, nil
}
```

### Key Go Invariants:
- Always wrap errors with `%w` to preserve the underlying error chain.
- Check error equality with `errors.Is(err, target)`.
- Extract structured error details with `errors.As(err, &target)`.
- **Multi-error combining (Go 1.20+):** Use native `errors.Join(err1, err2)` without external packages. `errors.Join` automatically discards `nil` arguments and returns `nil` if all inputs are `nil`.
```go
// Iterative error aggregation (nil-safe)
var err error
err = errors.Join(err, validateUsername(u))
err = errors.Join(err, validateEmail(e))
if err != nil {
    return err
}

// Slice unpacking
if len(errs) > 0 {
    return errors.Join(errs...)
}
```

## 4. Rust

In Rust, `Result<T, E>` is part of the standard library prelude:
```rust
use std::fmt;

#[derive(Debug)]
pub enum AppError {
    NotFound(String),
    Network(std::io::Error),
    Validation(String),
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AppError::NotFound(id) => write!(f, "Entity '{}' not found", id),
            AppError::Network(err) => write!(f, "Network I/O failure: {}", err),
            AppError::Validation(msg) => write!(f, "Validation error: {}", msg),
        }
    }
}

impl std::error::Error for AppError {}

// Propagation with the ? operator
pub fn fetch_record(id: &str) -> Result<Record, AppError> {
    let raw = std::fs::read_to_string(id).map_err(AppError::Network)?;
    parse_record(&raw).ok_or_else(|| AppError::NotFound(id.to_string()))
}
```

> [!TIP]
> In production Rust crates where dependency budgets permit, use [`dtolnay/thiserror`](https://github.com/dtolnay/thiserror) to generate the `Display` and `Error` boilerplate automatically via `#[derive(Error)]`.

## 5. Universal Generalization Across Other Languages

For languages outside the primary four (TS, Python, Go, Rust), apply the idiomatic pattern matching the runtime's design:

### A. First-Class Standard Library Sum Types
- **Swift (5.0+):** Built-in `Result<Success, Failure: Error>`:
  ```swift
  switch fetchUser(id) {
  case .success(let user): process(user)
  case .failure(let err):  logger.error("Failed: \(err)")
  }
  ```
- **Kotlin (1.3+):** Built-in `Result<T>` via `runCatching { ... }` or idiomatically via sealed hierarchies:
  ```kotlin
  sealed interface Result<out T> {
      data class Ok<out T>(val value: T) : Result<T>
      data class Err(val error: Throwable) : Result<Nothing>
  }
  ```
- **C++ (C++23):** Built-in `std::expected<T, E>` with monadic chaining (`.and_then()`, `.or_else()`), or `std::variant<T, E>` in C++17.

### B. Sealed Hierarchies & Pattern-Matched Records
- **C# (.NET 8+):** Discriminated record hierarchies:
  ```csharp
  public abstract record Result<T, E>;
  public record Ok<T, E>(T Value) : Result<T, E>;
  public record Err<T, E>(E Error) : Result<T, E>;
  ```
- **Java (Java 17+):** Sealed interfaces with record implementations:
  ```java
  public sealed interface Result<T, E> permits Result.Ok, Result.Err {
      record Ok<T, E>(T value) implements Result<T, E> {}
      record Err<T, E>(E error) implements Result<T, E> {}
  }
  ```

### C. Tagged Tuples & Dynamic Pattern Matching
- **Elixir & Erlang:** Idiomatic pattern-matched tuples in function heads or `with` blocks:
  ```elixir
  case fetch_user(id) do
    {:ok, user} -> process(user)
    {:error, reason} -> Logger.error("Failed: #{reason}")
  end
  ```
- **Ruby (3.0+):** Pattern matching on tagged tuples `[:ok, user]` or lightweight Result monads (`dry-monads`).
- **PHP (8.2+):** Typed return unions (`User|Failure`) and Disjunctive Normal Form (DNF) types, or controller-boundary exception-to-RFC-9457 mapping.
