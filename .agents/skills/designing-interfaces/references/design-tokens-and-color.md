# Design Tokens & Color Architecture

Design tokens represent the foundational visual values of an interface. Decoupling raw values (hex codes, pixel counts) into a semantic token hierarchy guarantees consistency, seamless light/dark mode transitions, and instant cross-platform portability.

---

## 1. The 12-Step Functional Color Scale

Adapted from the open-source Radix Color architecture, every color family (neutral slate, brand primary, warning amber, success emerald, danger ruby) is structured into a functional 12-step scale. Each step has an exact, invariant UI responsibility:

| Step | Functional Role | UI Purpose & Description |
| :---: | :--- | :--- |
| **1** | **App Background** | Main canvas / page background behind all surfaces. |
| **2** | **Subtle Background** | Secondary canvas, zebra-striping rows, sidebar background. |
| **3** | **Surface Rest** | Normal UI component surface (cards, inputs, dropdown menus). |
| **4** | **Surface Hover** | Hovered state for non-solid component surfaces. |
| **5** | **Surface Active** | Active / pressed / selected state for component surfaces. |
| **6** | **Subtle Border** | Subtle dividers, hair-lines, and inner card borders. |
| **7** | **Interactive Border** | Default borders on inputs, buttons, and form controls. |
| **8** | **Strong Border** | Hovered/focused component borders and active boundary lines. |
| **9** | **Solid Brand Fill** | High-contrast solid fill for primary buttons, tags, and badges. |
| **10** | **Solid Hover** | Hovered state for primary solid buttons and actions. |
| **11** | **Muted Text** | Secondary text, placeholders, metadata, and helper hints. |
| **12** | **High-Contrast Text** | Primary headings, body copy, and high-emphasis labels. |

---

## 2. Contrast Requirements & WCAG AA Discipline

Every foreground/background pairing must satisfy WCAG AA contrast algorithms:
- **Body & Normal Text (< 18pt / 24px):** Minimum contrast ratio of **4.5:1**.
- **Large Headings (>= 18pt / 24px) & UI Controls:** Minimum contrast ratio of **3.0:1**.

### Strict Semantic Pairing Rules:
- **Canvas (Step 1-2):** MUST pair with Step 12 for primary headings, Step 11 for subtitles.
- **Card/Input Surface (Step 3-5):** MUST pair with Step 7-8 for borders, Step 12 for text.
- **Solid Button (Step 9-10):** MUST pair with white text (`#ffffff`) or pure dark (`#000000`) based on the step's relative luminance. NEVER pair Step 9 with Step 11.
- **Badges & Tags (Step 3 Surface + Step 11 Text):** Pair a tinted background (Step 3/4) with a strong border (Step 6/7) and accessible colored text (Step 11).

---

## 3. Spacing Grid & Typography Tokens

### Spacing Scale (4pt Grid)
All padding, margin, gap, and dimension sizes must align to multiples of 4px:

```text
4px (1) -> 8px (2) -> 12px (3) -> 16px (4) -> 24px (6) -> 32px (8) -> 48px (12) -> 64px (16)
```
- **Control Sizing:** Compact (32px / h-8), Standard (40px / h-10), Large (48px / h-12).
- **Control Padding:** Horizontal padding should equal 1.5x to 2x the vertical padding (`py-2.5 px-4`).

### Shorthand Typography Roles
Always bind font-size, line-height, and font-weight together as a single typographic unit to avoid broken line wraps:

| Role | Weight | Size / Line-Height | Intended Usage |
| :--- | :--- | :--- | :--- |
| **Display** | Bold (700) | 36px / 44px (2.25rem / 2.75rem) | Hero metrics, landing headlines. |
| **Title-Large** | SemiBold (600) | 24px / 32px (1.5rem / 2rem) | Page titles (`<h1>`), section headers. |
| **Title-Medium** | SemiBold (600) | 18px / 24px (1.125rem / 1.5rem) | Card headers (`<h3>`), modal titles. |
| **Body-Normal** | Regular (400) | 14px / 20px (0.875rem / 1.25rem) | Standard data tables, forms, content. |
| **Body-Small** | Regular (400) | 12px / 16px (0.75rem / 1rem) | Metadata, table timestamps, secondary tags. |
| **Code** | Mono (500) | 12px / 16px (0.75rem / 1rem) | IDs, hash tokens, code snippets, logs. |

---

## 4. Z-Index Layer Hierarchy & Shadow Alignment

Never use arbitrary numbers like `z-index: 99999`. Define strict named layers and pair each layer with its corresponding elevation shadow:

| Z-Index Layer | Token Value | Paired Shadow | Typical Components |
| :--- | :---: | :--- | :--- |
| **behind** | -1 | None | Background decorative gradients. |
| **default** | 0 | None / Subtle (`0 1px 2px rgba(...)`) | Table rows, basic cards, content. |
| **sticky** | 100 | `shadow-sm` | Sticky headers, frozen table columns. |
| **dropdown** | 200 | `shadow-md` | Combobox menus, popover selections. |
| **overlay** | 300 | `shadow-lg` | Slide-over drawers, backdrop scrims. |
| **modal** | 400 | `shadow-xl` | Confirmation dialogs, edit modals. |
| **popover** | 500 | `shadow-2xl` | Tooltips, floating status pills. |
| **skipLink** | 600 | None | Accessibility skip-navigation links. |

*Stacking Context Rule:* Prefer creating a new stacking context using `isolation: isolate` on parent containers rather than escalating child `z-index` values.

---

## 5. Cross-Platform Token Implementation

### Web (Tailwind CSS v4 & Native CSS)
In `index.css`, declare your design tokens using `@theme` and `@theme inline` variables:

```css
@import "tailwindcss";

@theme {
  --color-primary: #2563eb;
  --color-primary-hover: #1d4ed8;
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}

:root {
  --app-bg: #f8fafc;        /* Step 1 */
  --app-card: #ffffff;      /* Step 3 */
  --app-border: #e2e8f0;    /* Step 6 */
  --app-fg: #0f172a;        /* Step 12 */
  --app-muted: #64748b;     /* Step 11 */
}

.dark {
  --app-bg: #090d16;        /* Step 1 */
  --app-card: #111827;      /* Step 3 */
  --app-border: #1f2937;    /* Step 6 */
  --app-fg: #f9fafb;        /* Step 12 */
  --app-muted: #9ca3af;     /* Step 11 */
}

@theme inline {
  --color-app-bg: var(--app-bg);
  --color-app-card: var(--app-card);
  --color-app-border: var(--app-border);
  --color-app-fg: var(--app-fg);
  --color-app-muted: var(--app-muted);
}
```

### Mobile (SwiftUI / Jetpack Compose)
```swift
// Swift / SwiftUI Token Extension
extension Color {
    static let appBg = Color("AppBackground")       // Step 1
    static let appCard = Color("AppCard")           // Step 3
    static let appBorder = Color("AppBorder")       // Step 6
    static let appFg = Color("AppForeground")       // Step 12
    static let appMuted = Color("AppMuted")         // Step 11
}
```

### Desktop / Cross-Platform (C# XAML / Python Qt)
```xml
<!-- C# WPF / Avalonia XAML Theme Dictionary -->
<ResourceDictionary>
    <SolidColorBrush x:Key="AppBgBrush" Color="#090D16" />
    <SolidColorBrush x:Key="AppCardBrush" Color="#111827" />
    <SolidColorBrush x:Key="AppBorderBrush" Color="#1F2937" />
    <SolidColorBrush x:Key="AppFgBrush" Color="#F9FAFB" />
</ResourceDictionary>
```
