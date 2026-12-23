---
name: containerizing-applications
description: Authors secure, minimal, multi-stage Dockerfiles and container configurations using Distroless, rootless execution, PID 1 init signal handling, and healthcheck probes. Use when containerizing microservices, writing Dockerfiles, hardening container images, or configuring Compose.
---

# Containerizing Applications

Authors production-grade, secure, and lean container definitions across polyglot stacks using multi-stage builds, Distroless runtime images, and AST security linting.

## When to Use This Skill
- Writing new `Dockerfile` definitions or migrating monolithic container builds.
- Hardening existing images against root privilege escalation or shell breakout.
- Eliminating PID 1 zombie process accumulation or unhandled `SIGTERM` signals.
- Configuring Docker Compose security policies (`read_only`, `cap_drop: [ALL]`).
- Integrating container vulnerability scanning, SLSA provenance, and SBOM attestation into CI/CD.

## Workflow

Every step has an observable, binary completion criterion. Do not advance until the criterion is met.

- [ ] **Step 1: Select Minimal Base Image** — Choose language-specific Distroless images (`gcr.io/distroless/static-debian13:nonroot` or `nodejs22-debian13:nonroot`) or minimal Debian/Alpine slim.  
  *Completion Criterion:* Base image omits unneeded build tools, shell interpreters, and package managers in final stage.
- [ ] **Step 2: Structure Multi-Stage Build** — Isolate dependency fetching and compilation in early builder stages. Copy only compiled artifacts and production dependencies into the final stage.  
  *Completion Criterion:* Final image excludes `devDependencies`, package manager caches, and C/C++ compiler toolchains.
- [ ] **Step 3: Enforce Non-Root Privilege (PoLP)** — Specify an explicit unprivileged user (`USER nonroot:nonroot` or `USER 1000:1000`) before the runtime command. Never ship images with root as the default user.  
  *Completion Criterion:* Inspecting image (`docker inspect --format '{{.Config.User}}' <image>`) outputs a non-root user or UID.
- [ ] **Step 4: Configure PID 1 & Signal Trapping** — Use JSON exec-form syntax for `ENTRYPOINT` and `CMD` per [dockerfile-hardening.md](references/dockerfile-hardening.md). Register explicit `SIGTERM` / `SIGINT` listeners in application code, or enable native container init (`docker run --init` / `init: true` in Compose) to reap zombies and forward signals.  
  *Completion Criterion:* Container exits with code `0` within the grace period upon receiving `docker stop` (`SIGTERM`).
- [ ] **Step 5: Define Native Healthchecks & Resource Limits** — Declare a shell-free `HEALTHCHECK` with reasonable timeouts. Pair Docker memory quotas with application runtime memory limits (e.g., `--max-old-space-size`).  
  *Completion Criterion:* `docker inspect` shows health status `healthy` after startup interval.
- [ ] **Step 6: Audit Against AST Security Rules & CI/CD Hardening** — Verify compliance against Hadolint rules (`DL3002`, `DL3025`, `DL3057`, `DL3022`, `DL3008`) in [dockerfile-hardening.md](references/dockerfile-hardening.md) and pin CI/CD build/scan pipelines per [ci-cd-pipelines.md](references/ci-cd-pipelines.md).  
  *Completion Criterion:* Zero critical or warning lints returned by `hadolint`; CI actions pinned to 40-char commit SHAs.

---

## Instructions

### 1. Base Image Selection Matrix

| Stack | Recommended Base Image | Key Hardening Benefits |
| :--- | :--- | :--- |
| **Go / Rust (Static)** | `gcr.io/distroless/static-debian13:nonroot` | Zero shell, zero package manager, ~2 MB total size, UID 65532 |
| **Node.js / TypeScript** | `gcr.io/distroless/nodejs22-debian13:nonroot` | Includes only Node.js runtime and glibc; excludes npm, sh, curl; UID 65532 |
| **Python** | `python:3.12-slim-bookworm` (`init: true`) | Purged apt cache, virtualenv copied to unprivileged `USER appuser` |
| **Java / JVM** | `gcr.io/distroless/java21-debian13:nonroot` | Stripped JRE, non-root user (UID 65532), container memory ergonomics |

### 2. Operational Heuristics & Rules

1. **The Exec-Form Invariant (Hadolint `DL3025`):**
   - NEVER use shell form: `CMD node index.js` spawns `/bin/sh -c "node index.js"`, which swallows `SIGTERM` and causes forced kills (`SIGKILL`) after timeout.
   - ALWAYS use JSON exec form: `CMD ["dist/index.js"]` (Distroless Node entrypoint) or `CMD ["node", "dist/index.js"]`.
2. **The Non-Root Invariant (Hadolint `DL3002`):**
   - The final instruction before `CMD` or `ENTRYPOINT` MUST declare a non-root `USER`.
3. **The Cache Invariant (Hadolint `DL3008` & `DL3018`):**
   - Always chain package installation with cache cleanup in the exact same `RUN` layer:
     `apt-get update && apt-get install -y --no-install-recommends <pkgs> && rm -rf /var/lib/apt/lists/*`.

---

## References

For concrete Dockerfile blueprints, AST rules, and CI/CD pipelines, see:
- [dockerfile-hardening.md](references/dockerfile-hardening.md) — Hadolint AST checklist, Distroless templates (Node.js & Go), PID 1 init mechanics, Compose security specs.
- [ci-cd-pipelines.md](references/ci-cd-pipelines.md) — Hardened GitHub Actions pipelines, commit SHA pinning, multi-arch buildx, Trivy scanning, SLSA provenance, and SBOM attestation.
