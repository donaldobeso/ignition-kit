# Logging & Probes Reference

Production guidelines and zero-dependency implementations for structured NDJSON logging, error serialization, trace correlation, and Kubernetes health probes.

---

## 1. Structured NDJSON Logging Specification

All logs must be emitted as single-line Newline Delimited JSON (NDJSON) to `stdout`. Human-readable multi-line formatting should only be applied via external log formatters in local development.

### Standard Log Event Schema
```json
{
  "level": 30,
  "time": 1792185600000,
  "pid": 1284,
  "hostname": "prod-api-7b8f99d94-x7k2q",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "req_id": "req-98f2b3a1",
  "msg": "Order payment processed successfully",
  "order_id": "ord-10492",
  "amount_cents": 4999
}
```

### Pino-Compatible Integer Severity Levels
Integer levels allow rapid zero-parsing severity filtering in log aggregation pipelines (e.g., Elasticsearch, ClickHouse, Loki):

| Level Name | Integer Value | Semantic Meaning & Trigger Criteria |
| :--- | :---: | :--- |
| `trace` | `10` | High-volume low-level diagnostics (e.g., raw payload hex dumps) |
| `debug` | `20` | Detailed step-by-step developer diagnostics (disabled in prod) |
| `info` | `30` | Normal business and operational milestones (requests, jobs) |
| `warn` | `40` | Handled anomalies, transient retries, degraded performance |
| `error` | `50` | Unhandled exceptions or failures requiring engineering attention |
| `fatal` | `60` | Critical unrecoverable crashes forcing immediate process exit |

---

## 2. Zero-Dependency Structured Logger

```javascript
class StructuredLogger {
  constructor(baseContext = {}, minLevel = 30) {
    this.baseContext = baseContext;
    this.minLevel = minLevel;
    this.pid = process.pid;
    this.hostname = require('node:os').hostname();
  }

  child(extraContext) {
    return new StructuredLogger({ ...this.baseContext, ...extraContext }, this.minLevel);
  }

  log(level, msg, data = {}) {
    if (level < this.minLevel) return;

    const entry = {
      level,
      time: Date.now(),
      pid: this.pid,
      hostname: this.hostname,
      ...this.baseContext,
      ...data,
      msg,
    };

    if (data.err instanceof Error) {
      entry.err = {
        message: data.err.message,
        name: data.err.name,
        stack: data.err.stack,
        code: data.err.code,
      };
    }

    process.stdout.write(JSON.stringify(entry) + '\n');
  }

  trace(msg, data) { this.log(10, msg, data); }
  debug(msg, data) { this.log(20, msg, data); }
  info(msg, data) { this.log(30, msg, data); }
  warn(msg, data) { this.log(40, msg, data); }
  error(msg, data) { this.log(50, msg, data); }
  fatal(msg, data) { this.log(60, msg, data); }
}
```

### Contextual Child Binding Pattern
Bind trace and request context once per HTTP request:
```javascript
const crypto = require('node:crypto');
const rootLogger = new StructuredLogger({ service: 'order-api' });

function requestLoggingMiddleware(req, res, next) {
  const traceHeader = req.headers['traceparent'];
  const trace = createTraceContext(traceHeader); // From telemetry-and-metrics.md
  const reqId = req.headers['x-request-id'] || `req-${crypto.randomBytes(4).toString('hex')}`;

  req.log = rootLogger.child({
    trace_id: trace.traceId,
    span_id: trace.spanId,
    req_id: reqId,
  });

  const startTime = process.hrtime.bigint();
  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    req.log.info('HTTP request completed', {
      method: req.method,
      path: req.url,
      status: res.statusCode,
      duration_ms: Number(elapsedMs.toFixed(2)),
    });
  });

  next();
}
```

---

## 3. Secret Redaction & Sanitization

Loggers must enforce automatic redaction before emitting output. Never log:
- Passwords, API keys, bearer tokens, cookies.
- Credit card PANs (PCI-DSS) or Social Security Numbers.

### Redaction Masking Function
```javascript
const SENSITIVE_KEYS = new Set(['password', 'token', 'authorization', 'secret', 'apiKey', 'cookie']);

function redactPayload(obj, depth = 0) {
  if (depth > 5 || !obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(item => redactPayload(item, depth + 1));

  const safe = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      safe[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      safe[key] = redactPayload(value, depth + 1);
    } else {
      safe[key] = value;
    }
  }
  return safe;
}
```

---

## 4. Kubernetes Probe Architecture (`/healthz` vs `/readyz`)

Proper probe design prevents cascading outages and traffic drops during rollouts.

```mermaid
flowchart TD
    subgraph Kubelet Probing
        Liveness["Liveness Probe (/healthz)"] -->|Fails 3x| Restart["Kill & Restart Pod"]
        Readiness["Readiness Probe (/readyz)"] -->|Fails 1x| Cutoff["Remove Pod from Service Endpoints"]
    end
    subgraph App State
        Cutoff -.->|Traffic Stopped| Draining["Drain In-Flight Requests"]
        Draining -.->|SIGTERM| Shutdown["Clean Process Exit"]
    end
```

### Probe Specification Table

| Probe Type | Endpoint | Checks Performed | Max Latency | Action on Failure |
| :--- | :--- | :--- | :--- | :--- |
| **Liveness** | `/healthz` | Process runtime event loop alive; memory below fatal leak threshold | `< 5ms` | Kubelet terminates container and restarts pod |
| **Readiness** | `/readyz` | Database ping, cache connection, circuit breakers closed, not shutting down | `<= 1000ms` | Kubelet removes pod from Service endpoints; no traffic routed |
| **Startup** | `/startupz` | Database migration completion, cache pre-warming | `< 10s` | Disables liveness probe until startup succeeds |

### Production Probe Handler Implementation
```javascript
let isShuttingDown = false;

function setupProbeEndpoints(app, dbPool) {
  // 1. Liveness Probe: Zero I/O, stays 200 during shutdown so Kubelet allows connection draining
  app.get('/healthz', (req, res) => {
    return res.status(200).json({ status: 'alive' });
  });

  // 2. Readiness Probe: Returns 503 on shutdown to stop new traffic; bounds DB check with cleared timer
  app.get('/readyz', async (req, res) => {
    if (isShuttingDown) {
      return res.status(503).json({ ready: false, reason: 'shutting_down' });
    }

    let timer;
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('DB Timeout')), 1000);
      });
      await Promise.race([dbPool.query('SELECT 1'), timeoutPromise]);
      return res.status(200).json({ ready: true });
    } catch (err) {
      return res.status(503).json({ ready: false, error: err.message });
    } finally {
      clearTimeout(timer);
    }
  });
}

function handleGracefulShutdown(server) {
  process.on('SIGTERM', () => {
    isShuttingDown = true; // /readyz immediately returns 503 while /healthz stays 200
    server.close(() => {
      process.exit(0);
    });
  });
}
```
