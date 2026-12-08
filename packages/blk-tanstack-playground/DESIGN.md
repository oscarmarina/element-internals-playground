# DESIGN.md — `blk-tanstack-playground`

> Following the [Google Stitch `DESIGN.md` specification](https://stitch.google.com/docs/design-md/specification): a single source of truth for visual identity, design tokens, component behavior, and UI guardrails.

## 1. Theme & Atmosphere

**Precision Form Studio** — an editorial, developer-focused playground that pairs high-craft form ergonomics with live state inspection.

- **Tone:** Crisp, structured, technical-editorial.
- **Philosophy:** Clarity over ornament. Every surface separates *authoring* (the form) from *observability* (TanStack state vs. native `FormData`).

## 2. Design Tokens

### Colors
- `color.canvas`: `#f4f6f9` (page background)
- `color.surface`: `#ffffff` (elevated form and inspector cards)
- `color.surface.subtle`: `#f8fafc` (grouped radio/checkbox container)
- `color.surface.code`: `#0f172a` (live JSON/FormData inspector)
- `color.ink.primary`: `#0f172a` (headings, primary labels)
- `color.ink.secondary`: `#475569` (helper copy, section descriptions)
- `color.ink.code`: `#e2e8f0` (inspector text)
- `color.primary`: `#0b57d0` (primary action & active focus accent)
- `color.primary.hover`: `#0842a0`
- `color.border`: `#dbe2ea` (hairline card and divider borders)
- `color.error`: `#b3261e` (validation errors)
- `color.success`: `#146c2e` (valid / submitted state)

### Typography
- `font.sans`: `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
- `font.mono`: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- `type.headline`: `1.5rem` / `700` / `-0.02em` tracking
- `type.section`: `0.75rem` / `600` / uppercase / `0.06em` tracking
- `type.body`: `0.9375rem` / `400` / `1.5` line-height
- `type.code`: `0.8125rem` / `400` / `1.5` line-height

### Spacing & Radii
- `space.card`: `2rem`
- `space.stack`: `1.25rem`
- `space.inline`: `0.75rem`
- `radius.card`: `12px`
- `radius.control`: `8px`
- `radius.pill`: `9999px`

## 3. Component Properties

- **Primary Button (`.btn-submit`):** `backgroundColor: color.primary`, `textColor: #ffffff`, `rounded: radius.control`, `height: 44px`.
- **Secondary Button (`.btn-reset`):** `backgroundColor: transparent`, `border: 1px solid color.border`, `textColor: color.ink.primary`, `rounded: radius.control`.
- **Status Pill (`.pill`):** `rounded: radius.pill`, semantic tint + WCAG AA text.
- **Native Custom Elements (`blk-input`, `blk-control`):** Styled via their CSS custom properties (`--control-element-color: color.primary`, `--control-element-error-color: color.error`).

## 4. Do's and Don'ts

- **Do** reserve `color.primary` for the single primary action per view and active control accents.
- **Do** maintain consistent border radii (`12px` outer cards, `8px` inner controls/panels, `9999px` pills).
- **Do** keep WCAG AA contrast (`>= 4.5:1`) on all text, including inside the dark inspector panel.
- **Do** respect `prefers-reduced-motion: reduce` on all transitions.
- **Don't** mix sharp (`0px`) and rounded corners in the same card hierarchy.
- **Don't** use `alert()` for submission feedback; render an accessible inline confirmation banner.
