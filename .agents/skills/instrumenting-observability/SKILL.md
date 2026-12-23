---
name: instrumenting-observability
description: Instruments structured NDJSON logging, Prometheus metrics, W3C distributed trace correlation, and Kubernetes health probes across microservices. Use when adding logs, metrics, traces, health/readiness endpoints, or debugging distributed latency.
---

# Instrumenting Observability

Architects and implements the three pillars of observability (structured logs, metrics, distributed traces) alongside Kubernetes health and readiness probes with zero external runtime bloat.

## When to Use This Skill
- Designing or adding structured JSON logging (`pino`-compatible schema, correlation IDs).
- Exposing Prometheus metrics (Counters, Gauges, Histograms) and `/metrics` exposition.
- Implementing W3C distributed tracing context propagation (`traceparent` header).
- Configuring non-blocking liveness (`/healthz`) and readiness (`/readyz`) probes.
- Investigating Node.js event loop lag, memory leaks, or distributed service latency.

## Workflow

Every step has an observable, binary completion criterion. Do not advance until the criterion is met.

- [ ] **Step 1: Extract & Propagate W3C Trace Context** — Read [telemetry-and-metrics.md](references/telemetry-and-metrics.md) to intercept incoming `traceparent` headers, parse version/traceId/spanId/flags, and bind a new child span ID to the execution context.  
  *Completion Criterion:* Outgoing downstream HTTP requests include the updated `traceparent` header with matching `trace_id`.
- [ ] **Step 2: Bind Structured NDJSON Logger** — Read [logging-and-probes.md](references/logging-and-probes.md) to instantiate a logger outputting single-line JSON with integer levels (`10`-`60`), ISO-8601/epoch timestamps, and contextual child fields (`trace_id`, `span_id`, `req_id`).  
  *Completion Criterion:* Emitted log lines parse cleanly as JSON and include `trace_id` and `level`.
- [ ] **Step 3: Instrument Prometheus Metrics** — Follow [telemetry-and-metrics.md](references/telemetry-and-metrics.md) to define standard metric primitives (Counters for request volume/errors, Gauges for resource utilization, Histograms for latency percentiles).  
  *Completion Criterion:* `GET /metrics` outputs compliant Prometheus text exposition (`# HELP`, `# TYPE`, metric values).
- [ ] **Step 4: Configure Dual Health Probes** — Follow [logging-and-probes.md](references/logging-and-probes.md) to separate liveness (`/healthz`) from readiness (`/readyz`). Never query databases or downstream dependencies in `/healthz`. Enforce <= 1000ms timeouts on `/readyz`.  
  *Completion Criterion:* `/healthz` returns `200 OK` in < 5ms without I/O; `/readyz` validates database ping with non-blocking timeout.
- [ ] **Step 5: Verify Telemetry Pipeline** — Send test requests, scrape `/metrics`, inspect correlated log output, and verify W3C trace continuity.  
  *Completion Criterion:* Log trace IDs match scraped spans and probe endpoints respond accurately to dependency health.

---

## Instructions

### 1. The Observability Triad Architecture

| Pillar | Format & Standard | Primary Use Case | Key Anti-Pattern |
| :--- | :--- | :--- | :--- |
| **Logs** | Single-line NDJSON with integer levels (`pino` spec) | High-cardinality discrete event recording | Unstructured text strings; logging raw passwords or tokens |
| **Metrics** | Prometheus text format (`version=0.0.4`) or OpenMetrics | Aggregated time-series gauges, counters, histograms | High-cardinality labels (e.g., user IDs or UUIDs in label values) |
| **Traces** | W3C `traceparent` (`00-${traceId}-${spanId}-${flags}`) | Request lifecycle tracking across network boundaries | Generating unlinked random IDs without downstream propagation |

### 2. Operational Heuristics & Rules

1. **The Probe Separation Rule:**
   - **`/healthz` (Liveness):** Confirms the process event loop is alive. Must execute purely in-memory (no database queries, no downstream network calls).
   - **`/readyz` (Readiness):** Confirms the service can accept customer traffic. Queries database connection pools and caches with a strict `<= 1000ms` non-blocking timeout. Returns `503 Service Unavailable` if degraded.
2. **The Metric Label Cardinality Rule:**
   - Labels MUST be finite enumerations (e.g., `method="GET"`, `status_code="200"`, `route="/users/:id"`).
   - NEVER use high-cardinality values (e.g., `user_id`, `email`, raw URLs with UUID query params) as metric label values. High cardinality causes memory exhaustion in Prometheus registries.
3. **The Trace-Log Correlation Rule:**
   - Every log message emitted during request processing MUST inherit `trace_id` and `span_id` from the active trace context.

---

## References

For deep implementations, zero-dependency parsers, and code templates, see:
- [telemetry-and-metrics.md](references/telemetry-and-metrics.md) — W3C `traceparent` parser/generator, Prometheus metric primitives, Node.js event loop lag measurement.
- [logging-and-probes.md](references/logging-and-probes.md) — Structured NDJSON logger schema, child logger context binding, `/healthz` vs. `/readyz` probe endpoints.
