# Animations, Motion Physics & Feedback Systems

Motion in a high-aesthetic interface must serve a structural purpose: communicating state transitions, providing physical tactile feedback, and guiding user focus. Motion must never feel sluggish, gratuitous, or disorienting.

---

## 1. The Standard Duration Scale

UI interactions must feel snappy and instantaneous. Adhering to strict duration tokens prevents the perceived sluggishness that ruins user experience:

| Token Name | Duration | UI Interaction Category |
| :--- | :---: | :--- |
| **motion.micro** | **100ms** | Hover state shifts, button color transitions, switch toggles, active scale press. |
| **motion.short** | **200ms** | Dropdown menus, tooltips, small popover expansions, checkbox checks. |
| **motion.medium** | **300ms** | Modal dialog entrances, slide-over drawer reveals, page layout shifts. |
| **motion.long** | **400ms** | Complex screen transitions, expandable data grids, multi-step wizards. |

### RFC 2119 Invariant Rules:
- **MUST** keep all micro-interactions <= 200ms.
- **MUST** keep modal/drawer transitions <= 300ms.
- **NEVER** exceed 400ms for standard UI feedback.
- **NEVER** introduce looping animations without user control (except loading indicators).

---

## 2. Easing Selection Decision Tree

The appropriate easing curve depends on whether an element is entering, exiting, or moving across the viewport:

```text
Is the element entering the screen?
  └── YES -> Ease-Out: cubic-bezier(0, 0, 0.2, 1) [Fast arrival, gentle stop]

Is the element exiting the screen?
  └── YES -> Ease-In: cubic-bezier(0.4, 0, 1, 1) [Quiet, accelerated departure]

Is the element morphing or moving across the screen?
  └── YES -> Smooth Spring: cubic-bezier(0.16, 1, 0.3, 1) [Natural deceleration]

Is this an in-place hover or color change?
  └── YES -> Ease-In-Out: cubic-bezier(0.4, 0, 0.2, 1) [Balanced shift]
```

---

## 3. Spring Physics Parameters

Spring animations provide a tactile, organic feel superior to linear or mechanical curves. Configure springs using three physical parameters:

- **Stiffness (Tension):** How aggressively the spring pulls toward its target (Default: 300–400).
- **Damping (Friction):** How quickly the spring settles (Default: 30–35).
- **Mass:** The weight of the object (Default: 1.0).

*Critical Rule:* Always aim for **critically damped** motion. Under-damped springs create bouncy, playful oscillations that cause visual fatigue in professional applications.

---

## 4. Universal Micro-Interaction Recipes

### Recipe A: Tactile Button Press (Zero Inline CSS)
```css
/* Button with instantaneous micro-transition */
.btn-interactive {
  transition: transform 100ms cubic-bezier(0.4, 0, 0.2, 1),
              background-color 150ms ease,
              border-color 150ms ease;
}

.btn-interactive:hover {
  transform: translateY(-1px);
}

.btn-interactive:active {
  transform: translateY(0) scale(0.98);
}
```

### Recipe B: Modern Accordion Expansion (Zero JavaScript Calculation)
Use CSS Grid `grid-template-rows` to smoothly animate dynamic heights without JavaScript DOM measurement:

```css
.accordion-content {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 250ms cubic-bezier(0.16, 1, 0.3, 1);
}

.accordion-content[data-state="open"] {
  grid-template-rows: 1fr;
}

.accordion-inner {
  overflow: hidden;
}
```

### Recipe C: Accessible Shimmer Skeleton Loading
```css
@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

.skeleton-shimmer {
  position: relative;
  overflow: hidden;
  background-color: var(--app-border);
}

.skeleton-shimmer::after {
  content: '';
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.05),
    transparent
  );
  animation: shimmer 1.5s infinite;
}
```

---

## 5. Reduced-Motion Accessibility Mandate

Users with vestibular disorders or motion sensitivity can suffer nausea or vertigo from animated interfaces. Every application must provide instantaneous, zero-latency alternatives when reduced motion is requested.

### Universal Web Reset:
Inject this reset into your root stylesheet (`index.css`):

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### Mobile & Native Hooks:
- **SwiftUI (iOS/macOS):**
  ```swift
  @Environment(\.accessibilityReduceMotion) var reduceMotion
  withAnimation(reduceMotion ? nil : .spring(response: 0.3, dampingFraction: 0.8)) {
      isExpanded.toggle()
  }
  ```
- **Jetpack Compose (Android):**
  Check system animation scale via `LocalLifecycleOwner` or custom accessibility helper to skip transitions.
- **C# / Windows (.NET MAUI / WPF):**
  Query `SystemParameters.ClientAreaAnimation` or `UISettings.AnimationsEnabled` to bypass storyboard transitions.
