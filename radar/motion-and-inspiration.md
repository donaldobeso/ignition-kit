# Motion, 3D & Design Inspiration

## Curated Shortlist

- **[Motion](https://motion.dev/)** — *React & JS animation library*
  - **What it does:** Handles spring physics, layout transitions, mount/exit animations, and scroll-linked effects with declarative APIs.
  - **Use when:** Building smooth UI transitions, interactive tabs, modals, or micro-interactions in React or vanilla JS.
  - **Watch out for:** Always wrap or configure reduced-motion support so users sensitive to motion stay comfortable.
  - **Repo:** motiondivision/motion
  - **Verified:** 2026-12

- **[GSAP](https://gsap.com/)** — *Timeline & scroll animation engine*
  - **What it does:** Orchestrates precise multi-step animation timelines and scroll-triggered choreography (`ScrollTrigger`) across DOM and SVG elements.
  - **Use when:** Crafting high-impact landing page sequences that need exact timing control beyond CSS transitions.
  - **Watch out for:** Heavy scroll-jacking hurts usability; keep scrolling natural and clean up triggers on unmount.
  - **Repo:** greensock/GSAP
  - **Verified:** 2026-12

- **[Lenis](https://lenis.dev/)** — *Lightweight smooth scrolling*
  - **What it does:** Smooths wheel and touch scroll momentum cleanly while staying compatible with native browser scroll positions and anchors.
  - **Use when:** Giving an editorial or portfolio landing page a fluid, deliberate scroll feel paired with GSAP or Motion.
  - **Watch out for:** Test keyboard scrolling, hash links, nested modals, and `prefers-reduced-motion` carefully before shipping.
  - **Repo:** darkroomengineering/lenis
  - **Verified:** 2026-12

- **[Rive](https://rive.app/)** — *Interactive vector animation runtime*
  - **What it does:** Runs tiny, stateful vector animations controlled live by app events, cursor position, or scroll state instead of static video files.
  - **Use when:** Adding responsive mascots, animated icons, or onboarding visuals that react to user input at low file size.
  - **Watch out for:** Requires learning the Rive editor (or collaborating with a designer) to author custom state machines.
  - **Verified:** 2026-12

- **[Three.js](https://threejs.org/)** — *WebGL/WebGPU 3D engine*
  - **What it does:** Renders real-time 3D scenes, shaders, particles, and lighting directly inside the browser canvas.
  - **Use when:** A hero showcase or interactive visualization genuinely earns 3D depth that flat HTML/CSS cannot express.
  - **Watch out for:** Heavy GPU/battery cost on mobile phones; gate behind lazy loading and provide a static fallback.
  - **Repo:** mrdoob/three.js
  - **Verified:** 2026-12

- **[React Three Fiber](https://r3f.docs.pmnd.rs/)** — *React renderer for Three.js*
  - **What it does:** Lets you build Three.js scenes declaratively as reusable React components with hooks and state.
  - **Use when:** Embedding interactive 3D elements inside a React or Next.js app without manual imperative scene glue.
  - **Watch out for:** Learn core Three.js concepts (cameras, lights, disposal) to avoid memory leaks and slow frame rates.
  - **Repo:** pmndrs/react-three-fiber
  - **Verified:** 2026-12

- **[Spline](https://spline.design/)** — *Browser 3D design & export tool*
  - **What it does:** Visual editor for designing interactive 3D scenes and exporting them straight to web embeds or React components.
  - **Use when:** Prototyping or shipping a sleek 3D hero visual without hand-coding shaders or geometry.
  - **Watch out for:** Watch final payload size and load time; unoptimized scenes can tank Core Web Vitals quickly.
  - **Verified:** 2026-12

- **[Magic UI](https://magicui.design/)** — *Animated React & Tailwind components*
  - **What it does:** Offers copy-paste animated components (marquees, bento grids, shimmering buttons, text effects) built for Tailwind and Motion.
  - **Use when:** Adding focused polish to a landing page or product launch site without building complex effects from scratch.
  - **Watch out for:** Use one or two accents sparingly; stacking ten flashing widgets makes sites look noisy and generic.
  - **Repo:** magicuidesign/magicui
  - **Verified:** 2026-12

- **[Aceternity UI](https://ui.aceternity.com/)** — *High-impact animated UI blocks*
  - **What it does:** Provides copy-paste hero sections, spotlights, parallax grids, and interactive cards built with Tailwind CSS and Motion.
  - **Use when:** Prototyping expressive marketing or showcase sections quickly.
  - **Watch out for:** Audit mobile responsiveness, contrast, and GPU usage on every pasted component before keeping it.
  - **Verified:** 2026-12

- **[Motion Primitives](https://motion-primitives.com/)** — *Minimalist motion component kit*
  - **What it does:** Focuses on restrained, crisp micro-interaction primitives (transitions, dialogs, morphing panels, text reveals).
  - **Use when:** You want subtle, high-craft product motion rather than loud marketing gimmicks.
  - **Watch out for:** Check dependency versions against your React and Motion setup when copying source files.
  - **Repo:** ibelick/motion-primitives
  - **Verified:** 2026-12

- **[React Bits](https://reactbits.dev/)** — *Creative animated UI components*
  - **What it does:** Large catalog of animated backgrounds, text treatments, and interactive cards with customizable props.
  - **Use when:** Exploring creative visual treatments for a portfolio or experimental showcase page.
  - **Watch out for:** Keep content legible above animated backgrounds and respect reduced-motion preferences.
  - **Repo:** DavidHDev/react-bits
  - **Verified:** 2026-12

- **[Fontshare](https://www.fontshare.com/)** — *Free high-craft typeface library*
  - **What it does:** Hosts free-for-commercial-use modern fonts (display, editorial, and clean sans-serifs) with fast web embeds.
  - **Use when:** Stepping past default Inter/Roboto styling so a site or portfolio carries a distinctive typographic voice.
  - **Watch out for:** Load only the exact font weights you actually use (typically 2–3) to keep page loads fast.
  - **Verified:** 2026-12

## Self-Updating Discovery Hubs

- **[Recent.design (formerly Godly)](https://recent.design/)** — *Curated web & motion showcase*
  - **What it does:** Continuously updated gallery spotlighting standout interactive websites, typography, and motion craft (`godly.website` redirects here).
  - **Use when:** Gathering visual taste references for pacing, layout hierarchy, and motion restraint before designing.
  - **Watch out for:** Study *why* a layout works rather than copying visual gimmicks that hurt clarity or speed.
  - **Verified:** 2026-12

- **[Awwwards](https://www.awwwards.com/)** — *Awarded interactive web showcase*
  - **What it does:** Publishes daily curated sites judged on design, usability, creativity, and technical execution.
  - **Use when:** Spotting new web design trends, transitions, and studio-level storytelling patterns.
  - **Watch out for:** Many winners prioritize spectacle over everyday usability or fast mobile performance.
  - **Verified:** 2026-12

- **[Mobbin](https://mobbin.com/)** — *Real-world product UX flow library*
  - **What it does:** Archives real screenshots and multi-step user flows from production web and mobile apps.
  - **Use when:** Designing practical onboarding, checkout, settings, or dashboard flows instead of guessing patterns.
  - **Watch out for:** Full browsing depth requires a paid plan, though free previews still cover useful baselines.
  - **Verified:** 2026-12

- **[Refero](https://refero.design/)** — *Web app UI reference library*
  - **What it does:** Indexes real production SaaS and web app screens organized by page type and UI element.
  - **Use when:** Benchmarking tables, empty states, navigation shells, and pricing layouts before building.
  - **Watch out for:** Adapt information hierarchy to your users instead of cloning another product's visual brand.
  - **Verified:** 2026-12

- **[Land-book](https://www.land-book.com/)** — *Landing page & portfolio gallery*
  - **What it does:** Curates clean landing pages, portfolios, and product sites filtered by industry and style.
  - **Use when:** Looking for fresh hero structures, copy density, and visual pacing for marketing or personal sites.
  - **Watch out for:** May restrict automated HTTP clients (`403`); open directly in a browser when reviewing references.
  - **Verified:** 2026-12
