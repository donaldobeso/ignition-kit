# Dockerfile Hardening & Runtime Security Reference

Production guidelines, AST lint rules, hardened Dockerfile blueprints, and init system mechanics.

---

## 1. Hadolint AST Security Rules Checklist

Enforce these AST rules across all Dockerfiles to prevent privilege escalation and container vulnerabilities:

| Rule Code | Severity | Requirement | Compliance Pattern |
| :--- | :--- | :--- | :--- |
| **`DL3002`** | Critical | Last `USER` must not be root | Declare `USER node` or `USER 1000:1000` before `CMD` |
| **`DL3025`** | Error | Always use JSON exec form | `CMD ["node", "dist/index.js"]` (never shell string) |
| **`DL3057`** | Warning | `HEALTHCHECK` instruction required | Define `HEALTHCHECK --interval=30s --timeout=3s CMD ...` |
| **`DL3022`** | Error | `COPY --from` must reference valid stage | Use explicit named stages: `COPY --from=builder ...` |
| **`DL3020`** | Warning | Use `COPY` instead of `ADD` | Use `COPY` for files/folders; reserve `ADD` for tar auto-extraction |
| **`DL3008`** | Warning | Pin package versions & purge apt cache | `apt-get install -y --no-install-recommends pkg=1.2 && rm -rf /var/lib/apt/lists/*` |
| **`DL3018`** | Warning | Pin package versions & purge apk cache | `apk add --no-cache pkg=1.2` |

---

## 2. Hardened Multi-Stage Dockerfile Blueprints

### Blueprint A: Node.js / TypeScript (Distroless Runtime)
```dockerfile
# Stage 1: Install all dependencies (including devDependencies for build)
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Stage 2: Build TypeScript source code
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Stage 3: Prune down to production-only node_modules
FROM node:22-bookworm-slim AS prod-deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Stage 4: Minimal Distroless runtime image
FROM gcr.io/distroless/nodejs22-debian13:nonroot AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NODE_OPTIONS="--max-old-space-size=384"

# Copy runtime assets and dependencies
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package.json ./

# Run as Distroless nonroot user (UID/GID 65532)
USER nonroot:nonroot

EXPOSE 3000

# Shell-free exec-form healthcheck using bundled Node.js runtime
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

# Exec form: directly executed by Distroless Node entrypoint without shell wrapper
CMD ["dist/index.js"]
```

### Blueprint B: Go / Rust Static Binary (Distroless Static)
```dockerfile
# Stage 1: Build static Go binary
FROM golang:1.24-bookworm AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build \
    -ldflags="-w -s -extldflags '-static'" \
    -trimpath \
    -o /bin/server ./cmd/server

# Stage 2: Distroless static scratch-like image
FROM gcr.io/distroless/static-debian13:nonroot
WORKDIR /app

COPY --from=builder /bin/server /app/server

# Nonroot user (UID 65532)
USER nonroot:nonroot

EXPOSE 8080

# No shell or curl in distroless: the binary must implement its own "-healthcheck" flag
# (application-side convention: HTTP GET /healthz on localhost, exit 0 on 2xx, else exit 1)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["/app/server", "-healthcheck"]

ENTRYPOINT ["/app/server"]
```

---

## 3. PID 1 Signal Trapping & Zombie Reaping

Containers execute their main command as **PID 1** inside the Linux PID namespace. In Linux:
1. **Default Signals Ignored:** If a process runs as PID 1, the kernel ignores default signal actions (`SIGTERM`, `SIGINT`) unless the process explicitly registers a signal handler. Shell forms like `CMD npm start` trap signals in `/bin/sh`, preventing the child Node.js app from receiving `SIGTERM`.
2. **Zombie Process Accumulation:** If an application spawns child processes that terminate, they become zombies (`defunct`) until reaped by PID 1 via `waitpid()`. If PID 1 does not reap them, they leak kernel PID table entries.

```mermaid
flowchart TD
    DockerStop["docker stop (SIGTERM)"] --> Init["PID 1 Init (--init / tini concept)"]
    Init -->|Forward SIGTERM| Child["Application Process"]
    Child -->|Stop Accepting Connections| Drain["Drain In-Flight Requests"]
    Init -->|waitpid() Reaps| Reaping["Orphaned Zombie Reaping"]
    Drain --> Exit["Clean Exit (Code 0)"]
    Exit --> InitExit["Container Terminated"]
```

### Native Container Init vs. Application Signal Handling
- **Distroless Images:** `gcr.io/distroless/nodejs22-debian13:nonroot` invokes `/nodejs/bin/node` directly as PID 1. Register explicit `SIGTERM` and `SIGINT` listeners in application code (see pattern below).
- **Native Runtime Init (Conceptual `tini` Pattern):** Rather than installing unmaintained external init binaries inside the image, enable the container runtime's built-in init process (`docker run --init` or `init: true` in Docker Compose), which injects a lightweight PID 1 init to forward signals and reap zombie children automatically.

### Application-Level Graceful Shutdown Pattern
```javascript
function setupGracefulShutdown(server, dbPool) {
  const shutdown = async (signal) => {
    console.log(`Received ${signal}, initiating graceful shutdown...`);
    server.close(async () => {
      console.log('HTTP server closed, closing database pools...');
      await dbPool.end();
      process.exit(0);
    });

    // Forced exit timeout if draining hangs
    setTimeout(() => {
      console.error('Forced shutdown timeout exceeded, terminating.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
```

---

## 4. Production Compose & Runtime Hardening

Lock down container execution using Linux namespaces, capabilities, and filesystem immutability:

```yaml
services:
  api:
    image: my-registry.io/api:1.0.0
    init: true                     # Inject native PID 1 init for zombie reaping & SIGTERM forwarding
    restart: unless-stopped
    read_only: true                # Mount root filesystem as read-only
    security_opt:
      - no-new-privileges:true     # Prevent setuid binary privilege escalation
    cap_drop:
      - ALL                        # Drop all Linux kernel capabilities
    cap_add:
      - NET_BIND_SERVICE           # Add back only if binding to privileged ports (< 1024)
    tmpfs:
      - /tmp:rw,noexec,nosuid,size=64M  # Ephemeral read-write tmpfs for temp files
    deploy:
      resources:
        limits:
          cpus: '1.5'
          memory: 512M             # Strict cgroup memory quota
        reservations:
          cpus: '0.5'
          memory: 256M
    healthcheck:
      test: ["CMD", "/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 10s
```
