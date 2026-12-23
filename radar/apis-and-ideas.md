# APIs & Project Ideas

## Curated Shortlist

- **[DummyJSON](https://dummyjson.com/)** — *Mock REST API*
  - **What it does:** Serves free fake JSON endpoints for products, users, carts, todos, quotes, and auth flows with zero backend setup.
  - **Use when:** You want realistic data to build and test a frontend, dashboard, or mobile app before wiring a real database.
  - **Watch out for:** Shared public sandbox; mutations are simulated and do not persist permanently.
  - **Verified:** 2026-12

- **[Mockoon](https://mockoon.com/)** — *Local mock API studio*
  - **What it does:** Lets you design and run local mock REST servers with custom rules, latency simulation, and status codes offline.
  - **Use when:** You need to develop against an API that does not exist yet or reproduce flaky error responses reliably.
  - **Watch out for:** Keep mock definitions version-controlled in git so teammates run the same contract.
  - **Repo:** mockoon/mockoon
  - **Verified:** 2026-12

- **[Swagger Editor](https://editor.swagger.io/)** — *Browser OpenAPI editor*
  - **What it does:** Validates OpenAPI YAML/JSON API specifications live in the browser and renders interactive endpoint docs.
  - **Use when:** You are designing or reviewing a REST API contract before writing server handlers.
  - **Watch out for:** Avoid pasting private tokens or sensitive internal schemas into the hosted browser editor.
  - **Verified:** 2026-12

- **[OpenAPI Specification](https://spec.openapis.org/oas/latest.html)** — *API contract standard*
  - **What it does:** Defines the vendor-neutral standard format for describing HTTP APIs, request bodies, auth schemes, and responses.
  - **Use when:** Frontend and backend need one shared source of truth for generated types, validation, or docs.
  - **Watch out for:** Over-documenting trivial internal scripts slows you down; use it at real service or client boundaries.
  - **Verified:** 2026-12

- **[JSONPlaceholder](https://jsonplaceholder.typicode.com/)** — *Classic fake REST API*
  - **What it does:** Provides simple `/posts`, `/comments`, `/users`, and `/todos` JSON endpoints for instant prototyping.
  - **Use when:** You need a tiny read-only endpoint in 10 seconds to verify `fetch`, loading states, or pagination.
  - **Watch out for:** Its GitHub repo was last pushed in July 2024; prefer DummyJSON or Mockoon for richer modern workflows.
  - **Verified:** 2026-12

## Self-Updating Discovery Hubs

- **[public-apis/public-apis](https://github.com/public-apis/public-apis)** — *Community directory of free public APIs*
  - **What it does:** Indexes hundreds of public APIs grouped by topic with auth requirements, HTTPS support, and CORS status.
  - **Use when:** You need real-world project idea fuel (weather, finance, games, transport, open data) instead of another basic todo app.
  - **Watch out for:** Always double-check live pricing, rate limits, and terms directly on each API provider's site.
  - **Verified:** 2026-12

- **[sindresorhus/awesome](https://github.com/sindresorhus/awesome)** — *Meta-index of curated tech lists*
  - **What it does:** Links to community-maintained "awesome" lists covering languages, frameworks, security, DevOps, and datasets.
  - **Use when:** Entering an unfamiliar engineering domain and wanting a fast map of top tools and references.
  - **Watch out for:** Treat linked items as leads to vet, never blind endorsements; check commit currency and licenses.
  - **Verified:** 2026-12
