# Cloud, Containers & DevOps

## Curated Shortlist

- **[The Twelve-Factor App](https://12factor.net/)** — *Cloud app design baseline*
  - **What it does:** Codifies 12 timeless rules for maintainable web services: config in env vars, stateless processes, port binding, logs as streams, and clean parity.
  - **Use when:** Architecting a backend or full-stack app meant to deploy cleanly across local, staging, and production.
  - **Watch out for:** Pragmatic baseline, not dogma—static sites do not need elaborate multi-process layouts.
  - **Verified:** 2026-12

- **[Docker Docs](https://docs.docker.com/)** — *Container & Compose documentation*
  - **What it does:** Official reference for Dockerfiles, multi-stage builds, rootless images, BuildKit caching, and Docker Compose orchestration.
  - **Use when:** Making dev environments reproducible across machines or packaging backend services for deployment.
  - **Watch out for:** Always pair with `.dockerignore` and non-root runtime users to avoid bloated or unsafe images.
  - **Verified:** 2026-12

- **[GitHub Actions Docs](https://docs.github.com/en/actions)** — *CI/CD automation reference*
  - **What it does:** Documents workflows, triggers, matrix builds, secrets, caching, permissions, and security hardening for GitHub-hosted CI.
  - **Use when:** Automating builds, tests, secret scans, link checks, and deployments straight from your repository.
  - **Watch out for:** Pin third-party actions to immutable 40-char commit SHAs and grant minimum `permissions:` (`contents: read`).
  - **Verified:** 2026-12

- **[Hadolint](https://github.com/hadolint/hadolint)** — *Dockerfile linter*
  - **What it does:** Checks Dockerfiles against best-practice rules and runs ShellCheck on `RUN` shell lines to catch bugs and image bloat early.
  - **Use when:** Reviewing or automating CI checks for any containerized service.
  - **Watch out for:** Ignore noisy rules only with a brief inline comment explaining why the exception is needed.
  - **Verified:** 2026-12

- **[OpenTelemetry](https://opentelemetry.io/)** — *Vendor-neutral observability standard*
  - **What it does:** Standard SDKs and wire format for collecting traces, metrics, and structured logs without locking into one monitoring vendor.
  - **Use when:** Debugging slow distributed requests or adding production monitoring beyond `console.log`.
  - **Watch out for:** Keep metric label cardinality low (never put raw user IDs or UUIDs into metric labels).
  - **Repo:** open-telemetry/opentelemetry-specification
  - **Verified:** 2026-12

- **[Crontab Guru](https://crontab.guru/)** — *Cron schedule translator*
  - **What it does:** Turns 5-field cron expressions (like `0 4 1 * *`) into plain English and previews upcoming run timestamps.
  - **Use when:** Writing scheduled GitHub Actions workflows, background jobs, or reminder triggers.
  - **Watch out for:** Double-check UTC vs. local time zone—GitHub Actions schedules always evaluate in UTC.
  - **Verified:** 2026-12

- **[Cloudflare Workers](https://www.cloudflare.com/products/workers/)** — *Global edge compute & static hosting*
  - **What it does:** Runs static sites and lightweight serverless edge functions globally with generous free quotas.
  - **Use when:** Hosting static portfolios, docs, fast APIs, or edge proxies at low or zero cost.
  - **Watch out for:** Edge runtime differs from full Node.js; confirm any native packages you need are supported.
  - **Verified:** 2026-12

- **[Vercel](https://vercel.com/)** — *Frontend & full-stack deployment platform*
  - **What it does:** Gives instant git-push deploys, preview URLs per pull request, and tight Next.js/React/Vite integration.
  - **Use when:** Shipping portfolios, SPA frontends, or serverless web apps with fast preview workflows.
  - **Watch out for:** Watch Hobby plan commercial-use rules and serverless function timeouts/bandwidth caps.
  - **Verified:** 2026-12

- **[Fly.io](https://fly.io/)** — *Container hosting platform*
  - **What it does:** Deploys any Dockerfile as lightweight VMs close to users across global regions.
  - **Use when:** Running persistent APIs, WebSockets, workers, or non-serverless stacks that need containers.
  - **Watch out for:** Always check current pricing, free-allowance changes, and volume backup rules before launching.
  - **Verified:** 2026-12

- **[Render](https://render.com/)** — *Managed web services & databases*
  - **What it does:** Hosts static sites, Docker/Node/Python services, cron jobs, and managed Postgres with simple git deploys.
  - **Use when:** Moving a full-stack side project from localhost to a public URL without managing Linux servers directly.
  - **Watch out for:** Free web instances sleep when idle (slow cold start), and free Postgres tiers expire unless upgraded.
  - **Verified:** 2026-12

- **[Supabase](https://supabase.com/)** — *Managed Postgres + Auth + Storage*
  - **What it does:** Bundles PostgreSQL with Row-Level Security (RLS), authentication, file storage, realtime subscriptions, and edge functions.
  - **Use when:** Building a full-stack app fast with real SQL, auth, and user-scoped data isolation out of the box.
  - **Watch out for:** Enable and test RLS policies on every table exposed to clients; free projects pause after inactivity.
  - **Repo:** supabase/supabase
  - **Verified:** 2026-12

- **[Neon](https://neon.com/)** — *Serverless PostgreSQL*
  - **What it does:** Managed Postgres featuring scale-to-zero compute and instant copy-on-write database branching per PR or environment.
  - **Use when:** You want clean Postgres without full BaaS lock-in, especially with serverless frontends.
  - **Watch out for:** Use pooled connection strings in serverless environments to avoid exhausting DB connections.
  - **Verified:** 2026-12

- **[Coolify](https://coolify.io/)** — *Self-hosted PaaS alternative*
  - **What it does:** Open-source dashboard that turns a single VPS into a Heroku/Vercel-style platform for apps, databases, and SSL certs.
  - **Use when:** You outgrow free-tier limits and want predictable flat VPS pricing across multiple side projects.
  - **Watch out for:** You own OS patches, backups, firewall rules, and uptime monitoring on your server.
  - **Repo:** coollabsio/coolify
  - **Verified:** 2026-12

## Self-Updating Discovery Hubs

- **[free-for.dev](https://free-for.dev/)** — *Searchable free-tier catalog*
  - **What it does:** Tracks free tiers across hosting, databases, auth, email, CI/CD, DNS, monitoring, and developer SaaS tools.
  - **Use when:** Picking affordable infrastructure for a prototype, portfolio, or learning project.
  - **Watch out for:** Free tiers change frequently; confirm limits and credit-card rules directly on each vendor's pricing page.
  - **Verified:** 2026-12

- **[ripienaar/free-for-dev](https://github.com/ripienaar/free-for-dev)** — *GitHub source for free-for.dev*
  - **What it does:** Community-maintained repo updated daily via pull requests adding newly launched or changed developer free tiers.
  - **Use when:** Auditing recent commits to discover fresh cloud or tooling options while avoiding discontinued tiers.
  - **Watch out for:** Community PRs occasionally lag vendor pricing changes—always verify on the vendor's site before committing.
  - **Verified:** 2026-12
