# Web & UI Engineering

## Curated Shortlist

- **[MDN Web Docs](https://developer.mozilla.org/en-US/)** — *Core web platform reference*
  - **What it does:** Authoritative documentation for HTML, CSS, JavaScript, Web APIs, HTTP headers, and browser security rules.
  - **Use when:** Checking exact syntax, semantics, or edge cases instead of guessing from blog posts.
  - **Watch out for:** Always verify browser compatibility tables at the bottom of a page before adopting newer APIs.
  - **Verified:** 2026-12

- **[DevDocs](https://devdocs.io/)** — *Fast multi-language docs aggregator*
  - **What it does:** Combines documentation for dozens of languages, frameworks, and tools into one keyboard-searchable app that works offline.
  - **Use when:** Switching between stacks frequently and wanting instant lookup without bouncing across ten doc sites.
  - **Watch out for:** Enable only the doc sets you actively use so offline storage stays small.
  - **Verified:** 2026-12

- **[Playwright](https://playwright.dev/)** — *Browser automation and E2E testing*
  - **What it does:** Drives real headless Chromium, Firefox, and WebKit browsers from code to click, type, assert UI state, and capture screenshots.
  - **Use when:** You need concrete Stage 4 proof that a web app renders and works across desktop and mobile viewports.
  - **Watch out for:** Slower than unit tests; reserve it for critical user journeys, auth boundaries, and visual checks.
  - **Repo:** microsoft/playwright
  - **Verified:** 2026-12

- **[Tailwind CSS](https://tailwindcss.com/)** — *Utility-first CSS framework*
  - **What it does:** Generates minimal CSS from class names mapped to your design tokens directly in markup.
  - **Use when:** Building consistent, responsive web interfaces quickly without maintaining sprawling custom stylesheet files.
  - **Watch out for:** Extract shared component primitives when the same long class strings repeat three or more times.
  - **Repo:** tailwindlabs/tailwindcss
  - **Verified:** 2026-12

- **[shadcn/ui](https://ui.shadcn.com/)** — *Copy-into-repo React component collection*
  - **What it does:** Copies accessible, styled UI primitives straight into your codebase so you own and customize the source directly.
  - **Use when:** You want production-ready dialogs, tables, forms, and menus without fighting an opaque component-library theme API.
  - **Watch out for:** You own upgrades and accessibility checks after copying components into your repo.
  - **Repo:** shadcn-ui/ui
  - **Verified:** 2026-12

- **[Lucide](https://lucide.dev/)** — *Open-source SVG icon set*
  - **What it does:** Provides clean, consistent stroke-based icons with tree-shakable packages for React, Vue, Svelte, and vanilla HTML.
  - **Use when:** You need crisp UI icons with uniform stroke weight instead of mixing random SVGs or emojis.
  - **Watch out for:** Import individual icons rather than wildcard icon barrels to keep bundles small.
  - **Repo:** lucide-icons/lucide
  - **Verified:** 2026-12

- **[OKLCH Color Picker](https://oklch.com/)** — *Perceptual color palette tool*
  - **What it does:** Lets you build and adjust CSS `oklch()` colors with predictable perceived lightness across light and dark themes.
  - **Use when:** Designing accessible color scales where step contrast stays consistent between hues.
  - **Watch out for:** Test contrast ratios against actual background surfaces before finalizing tokens.
  - **Verified:** 2026-12

- **[Squoosh](https://squoosh.app/)** — *Browser image compressor*
  - **What it does:** Compresses and converts PNG/JPEG images to WebP or AVIF locally inside your browser with side-by-side quality comparison.
  - **Use when:** Optimizing hero images, portfolio screenshots, or assets before committing them to a repo.
  - **Watch out for:** Manual single-image workflow; automate batch optimization in build scripts for large galleries.
  - **Verified:** 2026-12

- **[SVGOMG](https://svgomg.net/)** — *SVG optimizer*
  - **What it does:** Strips hidden editor metadata, extra decimals, and redundant groups from SVG files using SVGO with live preview.
  - **Use when:** Cleaning logos, illustrations, or custom icons exported from Figma or Illustrator.
  - **Watch out for:** Check that `viewBox` is preserved so icons scale cleanly inside responsive containers.
  - **Verified:** 2026-12

- **[Lighthouse](https://developer.chrome.com/docs/lighthouse/overview/)** — *Web quality auditor*
  - **What it does:** Scores web pages on performance, Core Web Vitals, accessibility, SEO, and best practices with actionable fixes.
  - **Use when:** Benchmarking a landing page, portfolio, or public web app before shipping.
  - **Watch out for:** Run against production builds in an incognito profile; dev servers distort timing scores badly.
  - **Verified:** 2026-12

- **[axe](https://www.deque.com/axe/)** — *Automated accessibility testing engine*
  - **What it does:** Flags common WCAG defects such as missing labels, invalid ARIA roles, and broken heading hierarchy in browser extensions or CI.
  - **Use when:** Auditing UI views for screen-reader and keyboard issues alongside Playwright tests.
  - **Watch out for:** Automated scans catch only a slice of accessibility problems; always tab through the UI manually too.
  - **Verified:** 2026-12

- **[WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)** — *WCAG contrast verifier*
  - **What it does:** Calculates exact foreground-to-background luminance contrast ratios against WCAG AA (`4.5:1` text, `3:1` UI) and AAA thresholds.
  - **Use when:** Verifying muted captions, placeholder text, buttons, and dark-mode surfaces.
  - **Watch out for:** Does not evaluate semi-transparent overlays; measure the final composited hex color.
  - **Verified:** 2026-12

## Self-Updating Discovery Hubs

- **[web.dev](https://web.dev/)** — *Modern web engineering guidance*
  - **What it does:** Publishes up-to-date Chrome team guides on Core Web Vitals, CSS features, responsive layout, security, and performance patterns.
  - **Use when:** Learning why a page feels slow or keeping current on platform capabilities replacing old JavaScript hacks.
  - **Watch out for:** Prefer widely available browser features over experimental proposals for production client work.
  - **Verified:** 2026-12

- **[Can I Use](https://caniuse.com/)** — *Live browser support matrix*
  - **What it does:** Tracks exact feature support percentages and caveats across desktop and mobile browsers.
  - **Use when:** Deciding whether a modern CSS or JS feature needs a fallback before using it.
  - **Watch out for:** Check mobile Safari and older Android WebView columns when targeting broad phone audiences.
  - **Verified:** 2026-12
