# Telemetry & Metrics Reference

Production guidelines and zero-dependency implementations for W3C distributed tracing, Prometheus metric exposition, and Node.js runtime metrics.

---

## 1. W3C Trace Context Specification

The W3C Trace Context recommendation standardizes distributed tracing across heterogeneous services using the HTTP `traceparent` header.

### Header Format
```text
traceparent: {version}-{trace_id}-{parent_id}-{trace_flags}
```
- **version:** 2 hex characters (`00` is current standard; `ff` is invalid).
- **trace_id:** 32 hex characters (16 bytes). Identifies the entire distributed trace. Must not be all zeros (`00000000000000000000000000000000`).
- **parent_id / span_id:** 16 hex characters (8 bytes). Identifies the caller's span. Must not be all zeros.
- **trace_flags:** 2 hex characters (8-bit field). Bit 1 (`01`) indicates sampled; `00` indicates not sampled.

### Native W3C Trace Parser & Generator (Node.js)
```javascript
const crypto = require('node:crypto');

const TRACEPARENT_REGEX = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/;

function parseTraceparent(header) {
  if (!header || typeof header !== 'string') return null;
  const match = header.trim().toLowerCase().match(TRACEPARENT_REGEX);
  if (!match) return null;

  const [_, version, traceId, parentId, flags] = match;
  if (version === 'ff') return null;
  if (traceId === '00000000000000000000000000000000') return null;
  if (parentId === '0000000000000000') return null;

  return {
    version,
    traceId,
    parentId,
    flags,
    isSampled: (parseInt(flags, 16) & 1) === 1,
  };
}

function createTraceContext(incomingHeader) {
  const parsed = parseTraceparent(incomingHeader);
  const traceId = parsed ? parsed.traceId : crypto.randomBytes(16).toString('hex');
  const spanId = crypto.randomBytes(8).toString('hex');
  const flags = parsed ? parsed.flags : '01'; // Default sampled

  return {
    traceId,
    spanId,
    parentId: parsed ? parsed.parentId : null,
    flags,
    traceparent: `00-${traceId}-${spanId}-${flags}`,
  };
}
```

---

## 2. Prometheus Metric Primitives

Prometheus models time-series data using 4 core metric types.

| Type | Semantics | Allowed Operations | Typical Use Cases |
| :--- | :--- | :--- | :--- |
| **Counter** | Monotonically increasing cumulative value | `inc(delta)` where `delta >= 0`, reset to `0` on restart | `http_requests_total`, `db_errors_total` |
| **Gauge** | Value that can arbitrarily rise and fall | `set(value)`, `inc(delta)`, `dec(delta)` | `memory_rss_bytes`, `db_active_connections` |
| **Histogram** | Samples observations into configurable buckets | `observe(value)` | `http_request_duration_seconds_bucket` |
| **Summary** | Calculates configurable quantiles over a sliding window | `observe(value)` | Client-side SLA percentiles |

### Label Hygiene & Anti-Patterns
- **Bounded Cardinality:** Labels MUST have small, predictable cardinality (< 100 variations per metric).
- **Approved Labels:** `method="GET"`, `status="200"`, `endpoint="/api/v1/orders"`.
- **Prohibited Labels:** Dynamic IDs (`user_id="12345"`), tokens, timestamps, or full request paths (`path="/orders/a3f-91c"`).

---

## 3. Prometheus Text Exposition Format (`version=0.0.4`)

Every `/metrics` endpoint must output UTF-8 text adhering strictly to the Prometheus exposition specification:

```text
# HELP http_requests_total Total number of HTTP requests processed.
# TYPE http_requests_total counter
http_requests_total{method="GET",status="200",handler="/readyz"} 4210
http_requests_total{method="POST",status="500",handler="/checkout"} 3

# HELP process_resident_memory_bytes Resident memory size in bytes.
# TYPE process_resident_memory_bytes gauge
process_resident_memory_bytes 67108864

# HELP http_request_duration_seconds HTTP request latency in seconds.
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{le="0.005"} 120
http_request_duration_seconds_bucket{le="0.01"} 350
http_request_duration_seconds_bucket{le="0.025"} 980
http_request_duration_seconds_bucket{le="0.05"} 1420
http_request_duration_seconds_bucket{le="+Inf"} 1500
http_request_duration_seconds_sum 24.321
http_request_duration_seconds_count 1500
```

### Pure Node.js Exposition Formatter
```javascript
function escapeLabelValue(val) {
  return String(val)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}

function formatMetric({ name, help, type, samples }) {
  const lines = [
    `# HELP ${name} ${escapeLabelValue(help)}`,
    `# TYPE ${name} ${type}`,
  ];
  for (const sample of samples) {
    const labelStr = sample.labels && Object.keys(sample.labels).length > 0
      ? `{${Object.entries(sample.labels).map(([k, v]) => `${k}="${escapeLabelValue(v)}"`).join(',')}}`
      : '';
    lines.push(`${name}${labelStr} ${sample.value}`);
  }
  return lines.join('\n');
}
```

---

## 4. Native Node.js Runtime Telemetry

Avoid heavy runtime APM agents by gathering critical V8 and OS metrics natively:

### Event Loop Lag (`perf_hooks.monitorEventLoopDelay`)
Event loop delay indicates thread starvation or excessive CPU-bound synchronous code:
```javascript
const { monitorEventLoopDelay } = require('node:perf_hooks');

const histogram = monitorEventLoopDelay({ resolution: 10 });
histogram.enable();

function getEventLoopMetrics() {
  return {
    minMs: (histogram.min / 1e6).toFixed(3),
    maxMs: (histogram.max / 1e6).toFixed(3),
    meanMs: (histogram.mean / 1e6).toFixed(3),
    p50Ms: (histogram.percentile(50) / 1e6).toFixed(3),
    p90Ms: (histogram.percentile(90) / 1e6).toFixed(3),
    p99Ms: (histogram.percentile(99) / 1e6).toFixed(3),
  };
}
```

### Memory & V8 Heap Telemetry
```javascript
const v8 = require('node:v8');

function getMemoryMetrics() {
  const mem = process.memoryUsage();
  const heap = v8.getHeapStatistics();

  return {
    rssBytes: mem.rss,
    heapTotalBytes: mem.heapTotal,
    heapUsedBytes: mem.heapUsed,
    externalBytes: mem.external,
    heapSizeLimitBytes: heap.heap_size_limit,
    physicalTotalBytes: heap.total_physical_size,
  };
}
```

---

## 5. Multi-Process Cluster & Worker Thread Aggregation

When using Node.js `cluster` or worker threads, individual processes maintain distinct memory spaces. Scraping worker ports directly causes inconsistent scraping and step-function charts.

### The Aggregator IPC Pattern
1. **Master / Primary Process:** Listens on the shared HTTP `/metrics` endpoint.
2. **Worker Registration:** Workers send local metric payloads via `process.send({ type: 'METRICS_COLLECT' })` upon receiving a scrape IPC request from the primary.
3. **Primary Merging:** The primary process sums counters, gauges, and histogram cumulative bucket counts (`_bucket{le="..."}`, `_sum`, `_count`) across matching worker label sets before outputting unified exposition text, enabling standard PromQL quantile queries:
   `histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))`.
