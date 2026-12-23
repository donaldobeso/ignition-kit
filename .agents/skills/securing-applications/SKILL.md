---
name: securing-applications
description: Hardens applications across the OWASP Top 10, auth/OIDC flows, JWT rotation, session security, and rate limiting. Use when auditing vulnerabilities, configuring security headers, mitigating injection/IDOR/SSRF, or implementing authentication safeguards.
---

# Securing Applications

Establishes proactive, defense-in-depth application security across web, API, and cloud runtimes. Codifies OWASP Top 10 mitigations, modern token lifecycles, cryptographic password hashing, strict session hygiene, and mandatory HTTP security headers.

## When to Use This Skill
- Auditing codebases or architectures for common vulnerabilities (SQLi, IDOR, SSRF, XSS, CSRF).
- Designing authentication flows (OAuth2/OIDC PKCE, JWT validation, refresh token rotation).
- Configuring secure session cookies and HTTP security response headers.
- Implementing brute-force defenses and multi-tier rate limiting.
- Storing credentials using memory-hard key derivation functions (Argon2id preferred, native `scrypt`, or bcrypt).

## Workflow

Every step has a checkable binary completion criterion. Do not advance until the criterion is met.

- [ ] **Step 1: Audit Data Ingestion & Injection Boundaries** — Read [owasp-playbook.md](references/owasp-playbook.md) to verify all queries, commands, and templates use parameterized builders.  
  *Completion Criterion:* Zero raw string concatenation in SQL, shell executions, or HTML templates.
- [ ] **Step 2: Enforce Object-Level Authorization (IDOR Defense)** — Follow [owasp-playbook.md](references/owasp-playbook.md) to bind database mutations and reads to authenticated session context.  
  *Completion Criterion:* Queries accessing user-owned resources enforce `WHERE user_id = :current_user` or database RLS.
- [ ] **Step 3: Harden Authentication & Token Lifecycles** — Read [auth-and-tokens.md](references/auth-and-tokens.md) to implement short-lived access tokens and single-use refresh token rotation.  
  *Completion Criterion:* Access tokens expire in <= 15 minutes; refresh token reuse triggers immediate family revocation.
- [ ] **Step 4: Configure HTTP Security Headers & Cookie Flags** — Deploy CSP, HSTS, and secure cookie attributes per [owasp-playbook.md](references/owasp-playbook.md).  
  *Completion Criterion:* Response headers include CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`; cookies set `HttpOnly; Secure; SameSite=Lax`.
- [ ] **Step 5: Deploy Tiered Rate Limiting & SSRF Guards** — Follow [auth-and-tokens.md](references/auth-and-tokens.md) and [owasp-playbook.md](references/owasp-playbook.md) to enforce sliding-window throttling and outbound egress validation.  
  *Completion Criterion:* Auth endpoints throttle brute-force attempts; outbound HTTP clients block private IP ranges and metadata services.

---

## Instructions

### 1. The Defense-in-Depth Hierarchy

```text
[Edge / Gateway]     ──> HTTPS/HSTS, Global Rate Limiting, DDoS Filtering
       │
[HTTP Transport]    ──> Security Headers (CSP, X-Frame-Options), Hardened Cookies
       │
[Authentication]    ──> OIDC PKCE, Argon2id / scrypt / bcrypt Passwords, Token Rotation
       │
[Authorization]     ──> Tenant Scoping (IDOR Defense), Least-Privilege RBAC
       │
[Data & Egress]     ──> Parameterized SQL Queries, Outbound SSRF Validation
```

### 2. Mandatory HTTP Security Headers Baseline

Every HTTP response from an application or API gateway must include these baseline headers:

| Header | Production Directive | Threat Mitigated |
| :--- | :--- | :--- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; object-src 'none'` | Cross-Site Scripting (XSS), data injection. |
| `Strict-Transport-Security`| `max-age=31536000; includeSubDomains; preload` | Man-in-the-Middle (MitM), protocol downgrades. |
| `X-Frame-Options` | `DENY` | Clickjacking attacks via iframe embedding. |
| `X-Content-Type-Options` | `nosniff` | MIME-type confusion attacks and executable scripts. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Sensitive query parameters leaked in HTTP Referer. |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Unauthorized device hardware access. |

### 3. Session & Cookie Hygiene Rules
- **Triple-Flag Requirement:** Session and auth cookies must always specify:
  - `HttpOnly`: Disallows JavaScript access via `document.cookie` (mitigates token theft via XSS).
  - `Secure`: Transmitted exclusively over encrypted HTTPS connections.
  - `SameSite=Lax` (or `Strict`): Blocks cross-site request forgery (CSRF) on ambient credential requests.
- **Session ID Regeneration:** Always regenerate the session ID immediately upon user authentication to eliminate Session Fixation attacks.
- **Storage Rule:** Never store long-lived refresh tokens or sensitive credentials in browser `localStorage` or `sessionStorage`.

### 4. Universal Security Anti-Goals & Red Flags

| Red Flag Pattern | Why It Fails | Mandatory Architecture Rule |
| :--- | :--- | :--- |
| String concatenation in SQL | Allows arbitrary SQL command injection (SQLi). | Use parameterized queries or safe ORM builders. |
| Fast hashes for passwords (SHA256/MD5) | Vulnerable to GPU brute-force attacks (> billions/sec). | Use Argon2id (preferred: m=64MB, t=3, p=4), native `scrypt` (`node:crypto` zero-dep option: N=32768, r=8, p=1), or bcrypt (cost >= 12). |
| Token in URL query (`?token=xyz`) | Logged in proxy access logs and browser histories. | Pass via `Authorization: Bearer` or `HttpOnly` cookie. |
| Fetching unvalidated user URLs | Enables SSRF attacks against internal network/cloud metadata. | Validate IP address against RFC 1918 and loopback. |
| `WHERE id = :id` without user check | Allows Insecure Direct Object References (IDOR/BOLA). | Always enforce `WHERE id = :id AND user_id = :current_user`. |
| Disabled CORS (`Access-Control-Allow-Origin: *` with credentials) | Allows cross-origin data theft of authenticated sessions. | Restrict allowed origins to explicit, trusted domains. |

---

## References

For deep implementation patterns, code snippets, and playbooks:
- [auth-and-tokens.md](references/auth-and-tokens.md) — OAuth2/OIDC PKCE flows, asymmetric JWT verification, refresh token rotation, native `scrypt` hashing, and sliding-window rate limiting.
- [owasp-playbook.md](references/owasp-playbook.md) — OWASP Top 10 polyglot mitigations (SQLi, IDOR, SSRF, XSS, CSRF), Argon2id / `scrypt` / bcrypt password hashing, and cookie hardening.
