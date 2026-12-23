---
name: designing-interfaces
description: Architects production-grade UI design systems, design tokens, component anatomies, micro-animations, and least-privilege UI rendering across web, mobile, and desktop platforms. Use when creating design systems, styling layouts, crafting reusable UI components, configuring accessible color palettes, or eliminating UI code duplication.
---

# Designing Interfaces

Architects consistent, accessible, and high-aesthetic UI design systems across web, mobile, and desktop platforms. Enforces token-driven consistency, compound component reuse, strict zero-inline-styles hygiene, and least-privilege UI rendering.

## When to Use This Skill
- Establishing or refactoring design tokens (colors, typography, spacing, elevation).
- Authoring reusable UI components (cards, dialogs, footers, tables, form controls).
- Eliminating duplicate UI code across different user roles or feature views.
- Implementing least-privilege UI rendering (permission-gated actions, column masking).
- Crafting micro-animations, spring transitions, and reduced-motion fallbacks.

## Workflow

Every step has a checkable binary completion criterion. Do not advance until the criterion is met.

- [ ] **Step 1: Formulate Design Tokens** — Read [design-tokens-and-color.md](references/design-tokens-and-color.md) to define 12-step functional color scales, 4pt spacing grids, and semantic tokens.  
  *Completion Criterion:* Contrast ratios pass WCAG AA (4.5:1 normal text, 3:1 UI controls); tokens mapped to platform variables.
- [ ] **Step 2: Scaffold Component Anatomies** — Read [layout-and-components.md](references/layout-and-components.md) to break layouts into compound primitives (Container, Header, Body, Footer).  
  *Completion Criterion:* Shared shells extracted for recurring UI structures (cards, footers, tables); zero duplicated wrapper markup.
- [ ] **Step 3: Model the 5 Interactive States** — Define styles for Rest, Hover, Focus-Visible, Active, and Disabled per [layout-and-components.md](references/layout-and-components.md).  
  *Completion Criterion:* Keyboard `:focus-visible` rings present; zero bare `:focus` or raw opacity-only disabled states.
- [ ] **Step 4: Implement Least-Privilege UI Composition** — Gate actions and filter data columns using permission predicates per [layout-and-components.md](references/layout-and-components.md).  
  *Completion Criterion:* Unauthorized actions gracefully disabled with tooltips or omitted; zero role-duplicated component files.
- [ ] **Step 5: Add Micro-Interactions & Motion** — Read [animations-and-feedback.md](references/animations-and-feedback.md) to attach subtle timing curves (<= 300ms) and spring physics.  
  *Completion Criterion:* All animated elements include zero-latency `prefers-reduced-motion` fallbacks.

---

## Instructions

### 1. The 3-Tier Design System Hierarchy
1. **Tier 1 (Design Tokens):** Raw and semantic values for color, spacing, typography, z-index, and elevation. Never use magic numbers in components.
2. **Tier 2 (Compound Primitives):** Unstyled or base-styled atomic building blocks (`Card`, `CardHeader`, `DialogFooter`, `Button`, `Table`, `Skeleton`, `EmptyState`, `Alert`). Primitives expose slot props (`children`, `actionSlot`, `telemetrySlot`) to absorb variations without code cloning.
3. **Tier 3 (Domain Shells & Layouts):** High-level feature compositions (Resource Cards, Ledger Tables, Page Headers, Form Layouts). Layouts are declared once and populated dynamically.

### 2. The 4 View States Invariant (Asynchronous Data Views)
Every data-fetching container, list, or dashboard view MUST explicitly design all 4 states:
1. **Loading State:** Geometry-matched `<Skeleton>` placeholders mimicking final layout dimensions (prevents Cumulative Layout Shift [CLS]; never blank screens or full-page blocking spinners).
2. **Empty State:** `<EmptyState>` with contextual icon/graphic, clear message explaining why no data is present, and a primary recovery CTA (`+ Create Resource` or `Clear Filters`).
3. **Error State:** `<Alert role="alert">` with human-readable error reason and an inline `Retry` action.
4. **Populated State:** High-aesthetic, token-aligned compound presentation (cards, tables, or feed items).

### 3. Token-Driven Styling (No Static Inline Styles)
- **Web Applications:** Avoid static inline `style={{ ... }}` for layout, colors, or typography because they bypass design tokens, breakpoints, and theme transitions. Use the project's styling system (Tailwind `@theme`, CSS custom properties, or CSS Modules), permitting dynamic CSS custom properties (e.g., `--progress`) when runtime computed values are needed.
- **Mobile & Desktop Applications:** Use platform theme dictionaries, SwiftUI `ViewModifier` chains, Jetpack Compose `MaterialTheme`, or C# XAML `Style` resources.

### 4. Universal Design Anti-Goals
An interface fails the quality bar if any of the following anti-patterns are present:
- **Harsh Pure Blacks/Whites:** Using `#000000` text on `#ffffff` backgrounds. Use tiered slate/zinc scales (Step 12 for high-contrast text, Step 1 for canvas).
- **Missing Focus Indicators:** Stripping outlines (`outline: none`) without providing high-contrast `:focus-visible` rings.
- **Silent Action Hiding:** Invisibly hiding buttons when users lack permissions without providing informative tooltips explaining why an action is restricted.
- **Missing View States:** Leaving views in blank or broken layouts during loading, empty data, or network failures.
- **Sluggish Transitions:** UI animations exceeding 300ms for standard interactions, creating perceived sluggishness.
- **Layout Shift on State Changes:** Adding borders on hover/focus that alter component dimensions instead of using inner box-shadows or outline rings.

### 5. UI Design Red Flags

| Red Flag Pattern | Why It Fails | Mandatory Architecture Rule |
| :--- | :--- | :--- |
| `style={{ marginTop: '12px' }}` | Bypasses design token hierarchy and breaks theme agility. | Use semantic spacing classes (`mt-3`, `gap-4`). |
| `ResourceFormFooter.tsx` + `DateFooter.tsx` | Clones identical flex/border wrapper markup across feature folders. | Extract a shared `<DialogFooter>` compound primitive. |
| `AdminTable.tsx` vs `ManagerTable.tsx` | Duplicates 90% of table markup for minor permission differences. | Use a single `<DataTable>` with permission-filtered columns. |
| Full-page blocking spinner on data load | Causes perceived latency and jarring layout jumps. | Use content-shaped `<Skeleton>` matching loaded cards/rows. |
| Blank container when list is empty | Leaves user confused whether data failed or is truly empty. | Render `<EmptyState>` with helpful explanation and primary CTA. |
| `z-index: 99999` | Triggers z-index escalation wars across dialogs and dropdowns. | Use strict semantic layer tokens (`behind` -> `skipLink`). |
| `opacity: 0.5` without `:disabled` | Fails accessibility; element remains focusable and clickable. | Use semantic `disabled` attributes and `:disabled` styles. |

---

## References

For concrete implementation guides and polyglot code templates, consult:
- [design-tokens-and-color.md](references/design-tokens-and-color.md) — 12-step functional color scale, HSL/OKLCH formulas, and Tailwind v4 `@theme` mapping.
- [layout-and-components.md](references/layout-and-components.md) — Compound component anatomies, shared card/footer shells, 5 interactive states, and CASL-style least-privilege gating.
- [animations-and-feedback.md](references/animations-and-feedback.md) — Duration scales (100-300ms), spring easing curves, and OS reduced-motion integration.
