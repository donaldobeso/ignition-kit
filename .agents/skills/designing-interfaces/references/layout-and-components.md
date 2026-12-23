# Layout, Components & Least-Privilege Architecture

Building resilient, scalable user interfaces requires strict component composition. Duplicating whole pages, tables, or cards for different user roles creates architectural drift. This guide establishes the compound component pattern, domain shells, the 4 view states, accessible form anatomies, and declarative least-privilege UI gating.

---

## 1. The 3-Level Component Hierarchy

```text
Level 1: Compound Primitives (Card, Dialog, Table, Input, Skeleton, EmptyState)
   └── Composed into:
Level 2: Domain Shells (ResourceCard, QueueItem, LedgerRow, FeedItem)
   └── Governed by:
Level 3: Least-Privilege UI Gating (Column Filters, Action Slots, State Masks)
```

1. **Level 1 (Compound Primitives):** Unstyled or token-bound building blocks that solve structural layouts, mobile stacking, borders, and accessibility once.
2. **Level 2 (Domain Shells):** Entity representations (e.g., Resources, Orders, Profiles) that define standard borders, dark-mode surfaces, and typography while exposing named slots.
3. **Level 3 (Least-Privilege Gating):** Contextual permissions that control what columns, actions, or telemetry widgets render based on user privileges.

---

## 2. Compound Primitives: Shared Shells & Dialogs

Never create isolated, single-use footers (`ResourceFormFooter.tsx`, `DatePickerFooter.tsx`) with duplicate flex layouts and border margins. Declare compound primitives once:

### Standard Dialog / Modal Footer Primitive
```tsx
// components/ui/dialog.tsx
export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={`flex flex-col-reverse sm:flex-row sm:justify-end sm:gap-3 border-t border-app-border pt-4 mt-6 ${className || ''}`}
      {...props} 
    />
  )
}
```

### Card Primitive Hierarchy
```tsx
// components/ui/card.tsx
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-2xl border border-app-border bg-app-card p-5 ${className || ''}`} {...props} />
}
export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`flex items-center justify-between pb-4 border-b border-app-border/40 ${className || ''}`} {...props} />
}
export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`pt-4 ${className || ''}`} {...props} />
}
```

---

## 3. Domain Shells & Slot Architecture

When an entity is viewed across multiple roles or contexts:
- **Anti-Pattern:** Authoring `AdminResourceCard.tsx`, `OperatorResourceCard.tsx`, and `ClientResourceCard.tsx`.
- **Production Standard:** A single `<ResourceCard>` domain shell accepting named slots:

```tsx
interface ResourceCardProps {
  resource: { id: string; name: string; status: string; description?: string }
  telemetrySlot?: React.ReactNode    // Detailed operational telemetry or badges
  actionSlot?: React.ReactNode       // Role-specific action buttons or menus
}

export function ResourceCard({ resource, telemetrySlot, actionSlot }: ResourceCardProps) {
  return (
    <Card className="hover:border-app-border-strong transition-all">
      <CardHeader>
        <h3 className="font-bold text-app-fg text-sm">{resource.name}</h3>
        <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full border bg-primary/10 text-primary border-primary/20">
          {resource.status}
        </span>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-app-muted">{resource.description || 'Active resource'}</p>
        {telemetrySlot}
        {actionSlot && <div className="mt-4 pt-3 border-t border-app-border/40 flex justify-end gap-2">{actionSlot}</div>}
      </CardContent>
    </Card>
  )
}
```

---

## 4. The 4 View States Architecture

Every data-fetching view or list container must handle all 4 states without layout shifts or blank screens:

```tsx
// 1. Loading Skeleton (prevents CLS; matches loaded geometry)
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`animate-pulse rounded-md bg-app-muted/20 ${className || ''}`} {...props} />
}

// 2. Empty State with Recovery CTA
interface EmptyStateProps {
  title: string
  description: string
  action?: { label: string; onClick: () => void }
}
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-dashed border-app-border">
      <div className="w-12 h-12 rounded-full bg-app-card flex items-center justify-center mb-3 text-app-muted">∅</div>
      <h4 className="text-sm font-semibold text-app-fg">{title}</h4>
      <p className="text-xs text-app-muted mt-1 max-w-sm">{description}</p>
      {action && (
        <button onClick={action.onClick} className="mt-4 px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary text-white">
          {action.label}
        </button>
      )}
    </div>
  )
}

// 3. Error Alert with Inline Retry
export function Alert({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-xs">
      <span>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="font-bold underline hover:text-red-300 transition-colors ml-4">
          Retry
        </button>
      )}
    </div>
  )
}
```

---

## 5. Accessible Form Field Anatomy

Banish disconnected `<label>` and `<input>` tags. Wire accessible IDs using `React.useId()`:

```tsx
// components/ui/form-field.tsx
import React, { useId } from 'react'

interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  description?: string
  error?: string
}

export function FormField({ label, description, error, required, ...inputProps }: FormFieldProps) {
  const id = useId()
  const descriptionId = `${id}-desc`
  const errorId = `${id}-error`
  const describedBy = [description && descriptionId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="space-y-1.5 text-left">
      <label htmlFor={id} className="block text-xs font-semibold text-app-fg">
        {label}
        {required && <span aria-hidden="true" className="text-red-500 ml-1">*</span>}
      </label>
      <input
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`w-full px-3 py-2 text-xs rounded-lg border bg-app-bg text-app-fg focus-visible:outline-2 focus-visible:outline-primary ${
          error ? 'border-red-500' : 'border-app-border'
        }`}
        {...inputProps}
      />
      {description && !error && <p id={descriptionId} className="text-[11px] text-app-muted">{description}</p>}
      {error && <p id={errorId} role="alert" className="text-[11px] text-red-500">{error}</p>}
    </div>
  )
}
```

---

## 6. Least-Privilege UI Rendering & Permission Gating

Instead of duplicating components across permission tiers, apply Action/Subject/Field gating:

```tsx
// lib/auth/permissions.tsx
export interface UserContext { role: 'admin' | 'operator' | 'auditor' | 'viewer' }

export function can(user: UserContext, action: string, subject: string, field?: string): boolean {
  if (user.role === 'admin') return true
  if (action === 'delete') return user.role === 'operator' && subject !== 'AuditLog'
  if (field === 'cost' || field === 'apiKey') return user.role === 'admin'
  return true
}

export function Can({ user, do: action, on: subject, passThrough, children }: {
  user: UserContext; do: string; on: string; passThrough?: boolean
  children: React.ReactNode | ((props: { isAllowed: boolean; reason?: string }) => React.ReactNode)
}) {
  const isAllowed = can(user, action, subject)
  if (typeof children === 'function') {
    return <>{children({ isAllowed, reason: isAllowed ? undefined : 'Insufficient privileges' })}</>
  }
  return isAllowed || passThrough ? <>{children}</> : null
}
```

### Action-Level Degradation:
```tsx
<Can user={currentUser} do="delete" on="Resource" passThrough>
  {({ isAllowed, reason }) => (
    <button 
      disabled={!isAllowed}
      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
        isAllowed ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'opacity-50 cursor-not-allowed bg-app-muted/10 text-app-muted'
      }`}
      title={reason}
    >
      Delete Resource
    </button>
  )}
</Can>
```

---

## 7. The 5 Interactive States Checklist

Every interactive element (button, input, select, row) MUST declare distinct styling for all 5 states:

| Interactive State | Web (CSS / Tailwind) | Mobile (SwiftUI / Compose) | Invariant Rule |
| :--- | :--- | :--- | :--- |
| **1. Rest** | Base classes | Default View | Clean token-aligned resting appearance. |
| **2. Hover** | `:hover` (e.g. `hover:bg-app-border`) | Pointer over / HoverEffect | Visual affordance that element is clickable. |
| **3. Focus-Visible** | `:focus-visible` (NEVER bare `:focus`) | `.focused()` state modifier | High-contrast 2px outline ring with offset. |
| **4. Active / Pressed** | `:active` (`active:scale-[0.98]`) | `.isPressed` ButtonStyle | Tactile physical feedback upon touch/click. |
| **5. Disabled** | `:disabled` / `aria-disabled="true"` | `.disabled()` modifier | Clear cursor change (`cursor-not-allowed`); never raw opacity alone. |

### Component State Modeling (`data-state`)
For state machines (accordion, tabs, dropdowns), use `data-state` attributes:
```css
[data-state="open"] { opacity: 1; transform: translateY(0); }
[data-state="closed"] { opacity: 0; transform: translateY(-4px); pointer-events: none; }
```
