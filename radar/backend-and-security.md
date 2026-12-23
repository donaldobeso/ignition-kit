# Backend, Testing & Security

## Curated Shortlist

- **[OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)** — *Practical app security checklists*
  - **What it does:** Concise, actionable guidance on password storage, sessions, JWTs, SQL injection, SSRF, XSS, file uploads, and headers.
  - **Use when:** Implementing authentication, authorization, uploads, or API security instead of relying on memory.
  - **Watch out for:** Apply controls relevant to your threat model rather than copying enterprise layers blindly into tiny apps.
  - **Verified:** 2026-12

- **[OWASP Top 10](https://owasp.org/projects/top-ten)** — *Standard web risk taxonomy*
  - **What it does:** Summarizes the ten most common and costly web application security risks (broken access control, injection, misconfig, etc.).
  - **Use when:** Doing a quick security sanity check before exposing an API or app publicly.
  - **Watch out for:** It is a baseline awareness list, not a complete security audit.
  - **Verified:** 2026-12

- **[OSV.dev](https://osv.dev/)** — *Open-source vulnerability database*
  - **What it does:** Aggregates known CVEs and security advisories across npm, PyPI, Go, Cargo, Maven, and other open-source ecosystems.
  - **Use when:** Checking whether a package version you plan to install (or already ship) has disclosed vulnerabilities.
  - **Watch out for:** Always check whether the vulnerable code path is actually reachable in your app before panicking over transitive alerts.
  - **Verified:** 2026-12

- **[Socket](https://socket.dev/)** — *Package supply-chain inspector*
  - **What it does:** Analyzes npm and open-source packages for risky behavior (install scripts, network calls, obfuscated code, typosquatting).
  - **Use when:** Vetting an unfamiliar package before adding it to your project dependencies.
  - **Watch out for:** Automated HTTP checks may return `403`; inspect package pages in a browser when reviewing risk signals.
  - **Verified:** 2026-12

- **[pkg-size.dev](https://pkg-size.dev/)** — *npm install & bundle footprint checker*
  - **What it does:** Measures exact download size, unpacked size, and transitive dependency count for any npm package.
  - **Use when:** Checking whether a helper library is worth installing versus writing `< 20` lines of native code.
  - **Watch out for:** High install size does not always equal browser bundle size when tree-shaking applies; verify both.
  - **Verified:** 2026-12

- **[Gitleaks](https://gitleaks.io/)** — *Git secret leak scanner*
  - **What it does:** Scans code and commit history for hardcoded API keys, tokens, passwords, and private certificates.
  - **Use when:** Guarding every repo locally and in CI (`.github/workflows/secret-scan.yml`) before pushes go public.
  - **Watch out for:** Personal GitHub accounts run Gitleaks Action free; GitHub Organizations require a free license key secret.
  - **Repo:** gitleaks/gitleaks
  - **Verified:** 2026-12

- **[Trivy](https://trivy.dev/)** — *Container, repo & IaC vulnerability scanner*
  - **What it does:** Scans Docker images, filesystems, lockfiles, and infrastructure configs for known CVEs and misconfigurations.
  - **Use when:** Shipping containerized apps or running Stage 3 security checks in CI pipelines.
  - **Watch out for:** Pin scanner versions and tune severity filters (`HIGH,CRITICAL`) so noise does not train teams to ignore alerts.
  - **Repo:** aquasecurity/trivy
  - **Verified:** 2026-12

- **[Bruno](https://www.usebruno.com/)** — *Git-friendly API client*
  - **What it does:** Stores HTTP API collections as plain text files right inside your repository instead of forcing cloud sync.
  - **Use when:** Testing and sharing REST or GraphQL requests with version control and zero Postman account bloat.
  - **Watch out for:** Store real secrets only in local git-ignored environment files, never inside committed request files.
  - **Repo:** usebruno/bruno
  - **Verified:** 2026-12

- **[Hoppscotch](https://hoppscotch.io/)** — *Lightweight web API client*
  - **What it does:** Fast, open-source browser/desktop API testing tool supporting REST, GraphQL, WebSockets, and SSE.
  - **Use when:** Quickly probing an API endpoint without installing a heavy desktop client.
  - **Watch out for:** Localhost requests from the hosted web app may need its browser extension or desktop build to bypass CORS.
  - **Repo:** hoppscotch/hoppscotch
  - **Verified:** 2026-12

- **[Vitest](https://vitest.dev/)** — *Fast JS/TS test runner*
  - **What it does:** Runs unit and integration tests natively with TypeScript, ESM, watch mode, and Jest-compatible assertions.
  - **Use when:** Testing Vite, React, Next.js, or modern Node/TypeScript projects.
  - **Watch out for:** Over-mocking hides real integration bugs; keep mocks strictly at external I/O boundaries.
  - **Repo:** vitest-dev/vitest
  - **Verified:** 2026-12

- **[pytest](https://docs.pytest.org/en/stable/)** — *Python testing framework*
  - **What it does:** Minimal-boilerplate Python test runner with fixtures, parametrization, and clear failure diffs.
  - **Use when:** Writing unit, API, or integration tests in any Python project.
  - **Watch out for:** Keep shared fixtures small and local so tests remain easy to read and isolate.
  - **Repo:** pytest-dev/pytest
  - **Verified:** 2026-12

- **[Transform](https://transform.tools/)** — *Instant schema & code converter*
  - **What it does:** Converts JSON, YAML, SVG, GraphQL, CSS, and SQL into TypeScript types, Zod schemas, Go structs, and more in-browser.
  - **Use when:** Bootstrapping typed contracts from a sample API payload in seconds.
  - **Watch out for:** Review generated optional/nullable fields carefully against real API edge cases.
  - **Verified:** 2026-12

- **[regex101](https://regex101.com/)** — *Interactive regex debugger*
  - **What it does:** Tests regular expressions live across JS, Python, Go, and PCRE flavors while explaining every token and spotting slow backtracking.
  - **Use when:** Writing or debugging non-trivial parsing or validation patterns.
  - **Watch out for:** Never test regexes against sensitive production logs or secrets; avoid regex when simple string methods work.
  - **Verified:** 2026-12

- **[jwt.io](https://www.jwt.io/)** — *JWT decoder & debugger*
  - **What it does:** Decodes JSON Web Token headers and claims locally in the browser to inspect issuer, audience, and expiry timestamps.
  - **Use when:** Debugging OAuth/OIDC or API authentication failures during local development.
  - **Watch out for:** Never paste real production tokens or private signing keys; decoding is not signature verification.
  - **Verified:** 2026-12

## Self-Updating Discovery Hubs

- **[OWASP/CheatSheetSeries](https://github.com/OWASP/CheatSheetSeries)** — *Continuously updated security repository*
  - **What it does:** Community-maintained GitHub source behind the OWASP cheat sheets, updated constantly as attacks and defenses evolve.
  - **Use when:** Tracking newly added guidance or checking recent revisions on auth, APIs, or cloud security.
  - **Watch out for:** Always cross-check examples against your framework's current built-in protections first.
  - **Verified:** 2026-12

- **[OSV.dev Advisory Feed](https://osv.dev/)** — *Live cross-ecosystem CVE search*
  - **What it does:** Aggregates continuously published advisories directly from GitHub Security Advisories, PyPA, Go, RustSec, and more.
  - **Use when:** Investigating newly reported vulnerabilities across any dependency ecosystem you adopt.
  - **Watch out for:** Pair manual lookups with automated CI scans so stale lockfiles get caught early.
  - **Verified:** 2026-12
