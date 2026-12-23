---
name: designing-apis
description: Architects production-grade REST, OpenAPI, gRPC, and webhook interfaces. Use when designing API contracts, structuring resource hierarchies, enforcing IETF idempotency keys, implementing HMAC-SHA256 webhook signatures, or configuring cursor pagination.
---

# Designing APIs

Architects contract-first, resilient, and secure APIs across distributed systems. Codifies RESTful resource hierarchies, protocol selection rubrics, RFC 9457 error contracts, OpenAPI 3.1 schemas, gRPC/Protobuf conventions, API deprecation lifecycles (RFC 8594/9213), IETF idempotency state machines, and Standard Webhook security.

## When to Use This Skill
- Designing public or internal RESTful APIs, OpenAPI 3.1 contracts, or gRPC services.
- Defining API versioning, deprecation timelines, and Sunset lifecycles.
- Implementing safe mutations and payment processing via `Idempotency-Key` headers.
- Building or consuming webhooks requiring cryptographic HMAC signatures and replay defense.
- Designing high-volume paginated endpoints resistant to quadratic database slowdowns.
- Establishing standardized HTTP status code mappings and machine-readable error responses.

## Workflow

Every step has a checkable binary completion criterion. Do not advance until the criterion is met.

- [ ] **Step 1: Determine Protocol & Architecture** — Select REST/OpenAPI or gRPC/Protobuf based on consumer requirements and draft schemas per [contracts-and-schemas.md](references/contracts-and-schemas.md).  
  *Completion Criterion:* Protocol chosen via the Protocol Selection Rubric; contract schema (OpenAPI 3.1 or `.proto`) drafted.
- [ ] **Step 2: Model Resources & URI Hierarchies** — Define plural noun resource paths without embedded verbs.  
  *Completion Criterion:* URIs follow `/resources/{id}/sub-resources`; operations map to standard HTTP verbs (`GET`, `POST`, `PATCH`, `DELETE`).
- [ ] **Step 3: Define Status Codes & Error Envelopes** — Map outcomes to precise HTTP status codes and RFC 9457 Problem Details.  
  *Completion Criterion:* Zero `200 OK` responses containing error payloads; 4xx/5xx responses return `application/problem+json`.
- [ ] **Step 4: Formulate Versioning & Deprecation Lifecycle** — Enforce URI versioning, RFC 8594 Sunset dates, and RFC 9213 Deprecation headers per [contracts-and-schemas.md](references/contracts-and-schemas.md).  
  *Completion Criterion:* Deprecated endpoints emit `Deprecation`, `Sunset`, and migration `Link` headers; zero silent breaking changes.
- [ ] **Step 5: Protect Mutations with Idempotency** — Implement the IETF atomic idempotency state machine on unsafe endpoints per [idempotency-and-pagination.md](references/idempotency-and-pagination.md).  
  *Completion Criterion:* `Idempotency-Key` header supported with SHA-256 fingerprint validation and atomic locking.
- [ ] **Step 6: Enforce Webhook & Pagination Standards** — Configure Standard Webhooks HMAC signatures ([webhooks-and-signatures.md](references/webhooks-and-signatures.md)) and cursor pagination ([idempotency-and-pagination.md](references/idempotency-and-pagination.md)).  
  *Completion Criterion:* Webhooks verify `webhook-signature` within a 5-minute window; list queries use keyset cursors.

---

## Instructions

### 1. Protocol Selection Rubric

| Criterion | Choose REST / OpenAPI 3.1 | Choose gRPC / Protobuf |
| :--- | :--- | :--- |
| **Primary Consumer** | Browser apps, third-party developers, public webhooks. | Internal microservices, backend-to-backend services. |
| **Performance Needs** | Standard web throughput; human-readable payloads. | Extreme throughput, ultra-low latency, binary serialization. |
| **Streaming Model** | Unidirectional Server-Sent Events (SSE) or WebSockets. | Native bidirectional streaming, client/server multiplexing. |
| **Tooling Ecosystem** | OpenAPI 3.1, Swagger UI, Postman, curl, standard proxies. | `buf`, `protoc`, generated typed clients across languages. |

### 2. REST Resource Hierarchy Conventions
- **Plural Nouns Only:** Use `/customers/{id}/orders`, never `/customer/{id}/createOrder` or `/getOrderDetails`.
- **Standard HTTP Verb Semantics:**
  - `GET`: Safe, idempotent retrieval. Must never alter state.
  - `POST`: Create a resource or execute an un-cached operation. Returns `201 Created` with a `Location: /resources/{id}` header.
  - `PATCH`: Partial update. Applies subset of fields.
  - `PUT`: Complete replacement of resource state.
  - `DELETE`: Remove resource. Returns `204 No Content` on success.
- **Query Parameter Filtering:** Reserve query parameters for non-resource modifiers: filtering (`?status=active`), sorting (`?sort=-created_at`), and pagination (`?starting_after=order_123&limit=25`).

### 3. HTTP Status Code Mapping Rubric

| Status Code | Exact Semantic Meaning | When to Use |
| :--- | :--- | :--- |
| **200 OK** | Successful read or synchronous mutation. | Returning data for `GET`, `PATCH`, or action endpoints. |
| **201 Created** | New resource successfully created. | `POST /resources` (must include `Location` header). |
| **204 No Content** | Action succeeded; no body returned. | `DELETE` or void mutations. Body must be empty. |
| **400 Bad Request** | Syntactically invalid payload. | Malformed JSON, unparseable types, missing headers. |
| **401 Unauthorized** | Missing or invalid authentication token. | Unauthenticated requests (bearer token expired/missing). |
| **403 Forbidden** | Authenticated, but lacks role permission. | Role-Based Access Control (RBAC) denial. |
| **404 Not Found** | Resource or route does not exist. | Invalid ID or hidden resource. |
| **409 Conflict** | State collision or concurrent mutation. | Duplicate unique key, concurrent idempotency lock. |
| **422 Unprocessable** | Syntactically valid, but semantically invalid. | Validation failure (e.g., date in past, email taken). |
| **429 Too Many Req** | Rate limit quota exceeded. | Must include `Retry-After: <seconds>` header. |
| **500 Internal Error** | Unhandled server-side crash. | Unexpected exception. Must never leak stack traces. |

### 4. RFC 9457 Problem Details Contract
All 4xx and 5xx error responses must use `application/problem+json`:
```json
{
  "type": "https://api.example.com/errors/invalid-payment",
  "title": "Unprocessable Entity",
  "status": 422,
  "detail": "The payment method has insufficient balance for transaction tx_456.",
  "instance": "/orders/ord_123/payments",
  "code": "insufficient_balance",
  "invalid_params": [
    { "name": "amount", "reason": "Amount exceeds card balance." }
  ]
}
```

### 5. API Deprecation & Sunset Lifecycle (RFC 8594 & RFC 9213)
When retiring an endpoint or field, never break existing clients abruptly. Emit standard HTTP deprecation headers:
```http
HTTP/1.1 200 OK
Deprecation: @1762819200
Sunset: Wed, 11 Nov 2026 00:00:00 GMT
Link: <https://api.example.com/v2/docs/migration>; rel="deprecation"; type="text/html"
```
- **`Deprecation` (RFC 9213):** Indicates the endpoint is deprecated as of a Unix timestamp (`@<seconds>`) or boolean `true`.
- **`Sunset` (RFC 8594):** An HTTP-date specifying the exact date after which the endpoint will return `404 Not Found` or `410 Gone`.
- **`Link`:** Canonical URL pointing to human-readable migration instructions.

### 6. Universal API Anti-Goals & Red Flags

| Red Flag Pattern | Why It Fails | Mandatory Architecture Rule |
| :--- | :--- | :--- |
| `200 OK` with `{ error: "msg" }` | Breaks HTTP caching, retries, and monitoring proxies. | Return standard 4xx/5xx status codes. |
| Verbs in URI (`/deleteUser`) | Breaks REST uniformity and tooling conventions. | Use `DELETE /users/{id}`. |
| Silent breaking schema change | Breaks downstream client deserialization without notice. | Use URI versioning and RFC 8594 `Sunset` headers. |
| `OFFSET 50000` pagination | Scans 50,000 index rows, causing quadratic DB slowdown. | Enforce cursor/keyset pagination (`starting_after`). |
| Unsigned Webhooks | Allows spoofed HTTP POST payloads to trigger mutations. | Sign with HMAC-SHA256 (`webhook-signature`). |
| Mutable Webhook IDs | Prevents clients from deduplicating repeated webhook events. | Provide immutable `webhook-id` in header. |
| Missing Idempotency on POST | Retries cause duplicate payments or duplicate orders. | Require `Idempotency-Key` on unsafe mutations. |

---

## References

For concrete implementation guides and security algorithms:
- [contracts-and-schemas.md](references/contracts-and-schemas.md) — OpenAPI 3.1 YAML specifications, Protobuf v3/gRPC service definitions, and RFC 8594/9213 lifecycle headers.
- [idempotency-and-pagination.md](references/idempotency-and-pagination.md) — IETF `Idempotency-Key` atomic lock state machine, SHA-256 fingerprinting, and keyset pagination.
- [webhooks-and-signatures.md](references/webhooks-and-signatures.md) — Standard Webhooks HMAC-SHA256 specification, 5-minute replay window, retry schedules, and SSRF defense.
