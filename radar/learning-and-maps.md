# Learning, Git & Architecture Maps

## Curated Shortlist

- **[Oh Shit, Git!?!](https://ohshitgit.com/)** — *Plain-English Git rescue guide*
  - **What it does:** Short, memorable recipes for fixing common Git mistakes (wrong branch commit, bad message, accidental undo, messy history).
  - **Use when:** You hit a Git tangle and want the safe, exact recovery commands without memorizing internals.
  - **Watch out for:** Always check `git status` and avoid force-pushing shared branches unless teammates expect it.
  - **Verified:** 2026-12

- **[Learn Git Branching](https://learngitbranching.js.org/)** — *Interactive Git sandbox*
  - **What it does:** Visualizes commits, branches, merges, rebases, and cherry-picks live in the browser through short puzzle levels.
  - **Use when:** Building true mental intuition for rebasing vs. merging instead of copy-pasting commands blindly.
  - **Watch out for:** Practice safe branching on throwaway repos before rewriting real history.
  - **Verified:** 2026-12

- **[Conventional Commits](https://www.conventionalcommits.org/)** — *Commit message specification*
  - **What it does:** Standardizes commit prefixes (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`) so humans and release tools can read intent fast.
  - **Use when:** Keeping repo history scannable or automating changelogs and semantic versioning later.
  - **Watch out for:** Keep messages focused on *what* and *why*; rigid formats never rescue giant mixed commits.
  - **Verified:** 2026-12

- **[Keep a Changelog](https://keepachangelog.com/)** — *Human-readable changelog format*
  - **What it does:** Defines a clean `Added / Changed / Deprecated / Removed / Fixed / Security` release log format for real users.
  - **Use when:** Shipping reusable libraries, CLIs, or open-source kits like `ignition-kit` that people upgrade over time.
  - **Watch out for:** Write for users, not as a raw dump of internal git commit messages.
  - **Verified:** 2026-12

- **[C4 Model](https://c4model.com/)** — *Pragmatic architecture diagramming*
  - **What it does:** Organizes software diagrams into four zoom levels: Context, Containers, Components, and Code—using simple boxes and clear arrows.
  - **Use when:** Explaining a multi-service or full-stack system cleanly without drowning readers in UML ceremony.
  - **Watch out for:** Most projects only need Context + Container diagrams; skip lower levels unless complexity earns them.
  - **Verified:** 2026-12

- **[ADR GitHub Organization](https://adr.github.io/)** — *Architecture Decision Records guide*
  - **What it does:** Explains how to log significant technical decisions (context, choice, alternatives, consequences) as short markdown files in git.
  - **Use when:** Making trade-offs you will forget six months later (database choice, auth model, hosting migration).
  - **Watch out for:** Record only meaningful, hard-to-reverse decisions—never turn minor edits into paperwork.
  - **Verified:** 2026-12

## Self-Updating Discovery Hubs

- **[roadmap.sh](https://roadmap.sh/)** — *Interactive developer skill maps*
  - **What it does:** Visual, community-updated roadmaps spanning Full-Stack, DevOps, Cloud, Cybersecurity, AI Engineering, and System Design.
  - **Use when:** Spotting blind spots *after* shipping a project so you pick one practical next skill to learn through real work.
  - **Watch out for:** Never treat a roadmap as a syllabus to memorize before building—that triggers procrastination fast.
  - **Verified:** 2026-12

- **[nilbuild/developer-roadmap](https://github.com/nilbuild/developer-roadmap)** — *GitHub source for roadmap.sh*
  - **What it does:** Open-source repository powering `roadmap.sh`, tracking new technologies and evolving engineering disciplines continuously.
  - **Use when:** Checking newly added topics, guides, or community PRs in your target engineering track.
  - **Watch out for:** Focus on timeless fundamentals first; trendy boxes rotate far faster than core principles.
  - **Verified:** 2026-12
