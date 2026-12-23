# Tech Stacks & Ecosystem Picker

On-demand decision guide for picking a proven stack on Day 0—never an exhaustive encyclopedia of every language or framework. Stays strictly inside `ignition-kit/radar/` and never locks `templates/base/` into one stack.

## Stack Picker (6 Proven Combos)

| Project Type | Default Combo | Solid Alternative | Use When | Watch Out For |
| :--- | :--- | :--- | :--- | :--- |
| **Static Site / Portfolio** | Astro (or Vite + React + TypeScript) + Tailwind CSS | Plain HTML/CSS/JS | Landing pages, docs, portfolios, marketing sites | Skip heavy single-page-app runtimes when content is mostly static |
| **Full-Stack Web App** | Next.js (or Vite + React + TypeScript) + PostgreSQL | Angular + FastAPI or Hono for stricter enterprise structure | Auth, dashboards, SaaS, CRUD apps | Pick one backend boundary early; avoid premature microservices |
| **Cross-Platform Mobile App** | Flutter | Expo (React Native + TypeScript) when sharing React code | Shipping iOS and Android from one codebase | Check native hardware and SDK plugin maturity before committing |
| **Backend API / Service** | FastAPI (Python) or Hono (TypeScript) + PostgreSQL | Go for high-concurrency, low-latency services | Standalone APIs, webhooks, background workers | Pair with OpenAPI contracts and DB connection pooling from Day 1 |
| **CLI / Automation Tool** | Zero-dependency Node.js (like `ignition-kit`) or Go binary | Python (`uv`) for scripting and data pipelines | Developer CLIs, CI helpers, automation | Keep runtime dependencies minimal so scripts stay portable across OSes |
| **AI / ML / Data Engineering** | Python + `uv` + PyTorch | scikit-learn / DuckDB for classical tabular ML and analytics | Training, evaluation pipelines, inference services | Lock Python and GPU/library versions (`uv.lock`) to avoid environment drift |

## Curated Shortlist

- **[React](https://react.dev/)** — *Component-based UI library*
  - **What it does:** Builds interactive web interfaces from composable components with the largest ecosystem of UI kits and tooling.
  - **Use when:** Building dynamic web apps, dashboards, or pairing with Next.js, Vite, or shadcn/ui.
  - **Watch out for:** React handles UI rendering only; decide routing, data fetching, and state boundaries intentionally.
  - **Repo:** react/react
  - **Verified:** 2026-12

- **[Angular](https://angular.dev/)** — *Full-featured web app framework*
  - **What it does:** Provides opinionated routing, forms, dependency injection, testing, and strict TypeScript architecture out of the box.
  - **Use when:** Working on larger structured apps or enterprise teams that benefit from uniform conventions.
  - **Watch out for:** Steeper initial concept overhead than lightweight libraries for tiny static sites.
  - **Repo:** angular/angular
  - **Verified:** 2026-12

- **[Next.js](https://nextjs.org/)** — *Full-stack React framework*
  - **What it does:** Combines React UI with file-based routing, server rendering, static generation, and server endpoints.
  - **Use when:** Shipping full-stack React web apps or SEO-sensitive sites that need both server and client rendering.
  - **Watch out for:** Keep server/client component boundaries simple; verify hosting behavior outside Vercel if self-hosting.
  - **Repo:** vercel/next.js
  - **Verified:** 2026-12

- **[Vite](https://vite.dev/)** — *Fast frontend build tool & dev server*
  - **What it does:** Serves ES modules instantaneously during development and bundles optimized production builds for React, Vue, Svelte, or vanilla TS.
  - **Use when:** Building client-side apps, SPAs, or lightweight tooling without full-stack framework complexity.
  - **Watch out for:** Client-only apps do not provide server-side rendering or SEO pre-rendering by default.
  - **Repo:** vitejs/vite
  - **Verified:** 2026-12

- **[Astro](https://astro.build/)** — *Content-first static & islands framework*
  - **What it does:** Renders zero-JavaScript HTML by default and hydrates interactive React/Vue/Svelte islands only where needed.
  - **Use when:** Building fast portfolios, blogs, docs, or landing pages where load speed and readability matter most.
  - **Watch out for:** Heavily stateful real-time dashboards usually fit Vite + React or Next.js better.
  - **Repo:** withastro/astro
  - **Verified:** 2026-12

- **[TypeScript](https://www.typescriptlang.org/)** — *Typed superset of JavaScript*
  - **What it does:** Catches shape mismatches, missing null checks, and bad refactors at build time across frontend and Node.js code.
  - **Use when:** Starting nearly any JavaScript app larger than a throwaway script.
  - **Watch out for:** Keep `strict: true` enabled and avoid `any` escape hatches that hide real contract bugs.
  - **Repo:** microsoft/TypeScript
  - **Verified:** 2026-12

- **[Flutter](https://flutter.dev/)** — *Cross-platform UI toolkit (Dart)*
  - **What it does:** Compiles a single Dart codebase to native iOS, Android, desktop, and web apps using its own high-FPS rendering engine.
  - **Use when:** Building visually consistent mobile apps across Android and iOS with one team and codebase.
  - **Watch out for:** Large web bundles compared to plain HTML/JS; check third-party native plugin maintenance before adopting.
  - **Repo:** flutter/flutter
  - **Verified:** 2026-12

- **[Expo](https://expo.dev/)** — *Managed React Native platform*
  - **What it does:** Streamlines React Native mobile apps with typed routing, unified native APIs, and cloud/local build workflows.
  - **Use when:** Targeting iOS and Android while reusing existing React and TypeScript skills.
  - **Watch out for:** Custom native C++/Swift/Kotlin modules may require prebuild/dev-client workflows instead of Expo Go.
  - **Repo:** expo/expo
  - **Verified:** 2026-12

- **[FastAPI](https://fastapi.tiangolo.com/)** — *Modern Python API framework*
  - **What it does:** Builds typed async REST APIs from Python type hints with automatic request validation and OpenAPI docs.
  - **Use when:** Shipping backend APIs, data/AI endpoints, or internal services in Python.
  - **Watch out for:** Avoid blocking sync I/O inside `async def` handlers or you will stall the event loop.
  - **Repo:** fastapi/fastapi
  - **Verified:** 2026-12

- **[Hono](https://hono.dev/)** — *Lightweight web standards API framework*
  - **What it does:** Fast, tiny TypeScript router built on Web Standard `Request`/`Response` objects that runs on Node.js, Bun, Deno, and edge runtimes.
  - **Use when:** Writing clean, portable backend APIs or proxies in TypeScript without heavy framework bloat.
  - **Watch out for:** Check runtime compatibility for Node-specific libraries if deploying to edge environments.
  - **Repo:** honojs/hono
  - **Verified:** 2026-12

- **[Go](https://go.dev/)** — *Compiled concurrent systems language*
  - **What it does:** Produces small, fast static binaries with straightforward syntax, strong stdlib networking, and simple concurrency primitives.
  - **Use when:** Building durable APIs, CLIs, background workers, or container services where memory and latency matter.
  - **Watch out for:** Explicit error handling feels verbose at first; keep error wrapping consistent at package boundaries.
  - **Repo:** golang/go
  - **Verified:** 2026-12

- **[PostgreSQL](https://www.postgresql.org/)** — *Relational SQL database*
  - **What it does:** Battle-tested ACID database supporting relational joins, strict constraints, JSONB, full-text search, and vector extensions.
  - **Use when:** Almost any backend or full-stack app needing reliable structured storage.
  - **Watch out for:** Add indexes for real query paths and use connection pooling in serverless environments.
  - **Repo:** postgres/postgres
  - **Verified:** 2026-12

- **[PyTorch](https://pytorch.org/)** — *Deep learning & tensor framework*
  - **What it does:** Industry-standard Python framework for neural network training, GPU acceleration, and model experimentation.
  - **Use when:** Building, fine-tuning, or evaluating custom ML/AI models.
  - **Watch out for:** Match CUDA/MPS/CPU wheel builds carefully; start with simple baselines before scaling compute.
  - **Repo:** pytorch/pytorch
  - **Verified:** 2026-12

- **[uv](https://docs.astral.sh/uv/)** — *Fast Python package & project manager*
  - **What it does:** Replaces slow scattered pip/venv/pyenv setups with one fast tool and deterministic `uv.lock` files.
  - **Use when:** Starting or maintaining any Python API, CLI, or ML project.
  - **Watch out for:** Commit `uv.lock` for applications; keep environment setups reproducible in CI.
  - **Repo:** astral-sh/uv
  - **Verified:** 2026-12

## Self-Updating Discovery Hubs

- **[Thoughtworks Technology Radar](https://www.thoughtworks.com/radar)** — *Biannual engineering adopt/trial/assess/hold radar*
  - **What it does:** Classifies emerging and mature languages, frameworks, platforms, and techniques from real production delivery experience.
  - **Use when:** Checking whether a hot tool has reached production maturity or is fading into Hold.
  - **Watch out for:** Written from enterprise consulting contexts—weight advice against your actual solo or small-team scale.
  - **Verified:** 2026-12

- **[State of JS](https://stateofjs.com/)** — *Annual JavaScript ecosystem survey*
  - **What it does:** Tracks usage, retention, and developer satisfaction across frontend frameworks, build tools, runtimes, and testing libraries.
  - **Use when:** Comparing rising JS/TS contenders against established defaults before starting a new web project.
  - **Watch out for:** Survey respondents skew toward early adopters; treat trends as signals, not mandates to rewrite working code.
  - **Verified:** 2026-12

- **[Stack Overflow Developer Survey](https://survey.stackoverflow.co/)** — *Broad annual developer ecosystem baseline*
  - **What it does:** Measures real-world language, database, cloud, and tooling adoption across tens of thousands of developers globally.
  - **Use when:** Checking long-term hiring, community support, and ecosystem staying power across stacks.
  - **Watch out for:** High popularity lags emerging tools slightly; pair it with State of JS and Thoughtworks Radar.
  - **Verified:** 2026-12

- **[OSS Insight](https://ossinsight.io/)** — *Live GitHub open-source trend analytics*
  - **What it does:** Visualizes real-time repository activity, contributor velocity, and ecosystem momentum from GitHub event data.
  - **Use when:** Comparing two competing libraries or spotting fast-growing vs. stalling open-source projects.
  - **Watch out for:** Star spikes reflect marketing hype as often as quality; run `scouting-repositories` before adopting anything.
  - **Verified:** 2026-12
