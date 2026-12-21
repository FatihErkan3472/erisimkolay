# ErişimKolay Design System (Master)

Synthesized from `anthropics/skills` (`frontend-design`) and `nextlevelbuilder/ui-ux-pro-max-skill` (`Accessible & Ethical` + `Accessibility First`).

## Aesthetic Direction
- **Identity:** Turkish civic/engineering accessibility workbench — calm, precise, authoritative, print-ready.
- **Anti-patterns eliminated:** Dark teal-indigo gradient hero, decorative blur bubbles, single-phrase gradient headline highlight, ALL-CAPS badges, pastel emoji SaaS feature cards, negative-margin floating boxes, pill-shaped gradient buttons, unprompted entrance animations, middle-dot meta chains, and `→` link arrows.

## Color Tokens (WCAG AA/AAA Verified)
| Role | Hex | CSS Variable | Notes |
|------|-----|--------------|-------|
| Canvas | `#F5F7FA` | `--bg` | Cool light neutral |
| Surface | `#FFFFFF` | `--surface` | Working panels and cards |
| Subtle Surface | `#EEF2F6` | `--surface-subtle` | Table headers, status wells |
| Code Surface | `#0F172A` | `--surface-code` | HTML editor |
| Primary Ink | `#0F172A` | `--ink` | > 16:1 on white |
| Secondary Ink | `#334155` | `--ink-secondary` | > 10:1 on white |
| Muted Ink | `#475569` | `--ink-muted` | > 7.5:1 on white (AAA) |
| Brand Navy | `#0D2D4D` | `--brand` | Headings, brand mark |
| Interactive Accent | `#0B57D0` | `--accent` | Primary CTA & links (6.5:1 on white) |
| Accent Hover | `#0842A0` | `--accent-hover` | > 8.5:1 on white |
| Critical | `#991B1B` / `#FEF2F2` | `--crit` / `--crit-bg` | Border `#DC2626` |
| Serious | `#9A3412` / `#FFF7ED` | `--ser` / `--ser-bg` | Border `#EA580C` |
| Moderate | `#854D0E` / `#FEFCE8` | `--mod` / `--mod-bg` | Border `#CA8A04` |
| Minor | `#1E40AF` / `#EFF6FF` | `--min` / `--min-bg` | Border `#2563EB` |
| Pass / OK | `#166534` / `#F0FDF4` | `--ok` / `--ok-bg` | Border `#16A34A` |

## Typography
- **UI & Body:** `Atkinson Hyperlegible Next` (400, 500, 600, 700, full Turkish `latin-ext`), fallback `"Segoe UI", system-ui, sans-serif`.
- **Code & Tabular Metrics:** `IBM Plex Mono` (400, 500, 600), `font-variant-numeric: tabular-nums`.

## Accessibility Standards Built In
- Skip link (`Ana içeriğe geç`) on all pages (WCAG 2.4.1 / BK 16).
- `scroll-padding-top` matching sticky header height (WCAG 2.2 Focus Not Obscured).
- High-contrast dual-ring `:focus-visible` indicator (WCAG 2.2 Focus Appearance).
- Minimum `44px` interactive control height and responsive `.table-wrap` overflow handling.
- Inline SVG icons (`aria-hidden="true"`, consistent stroke width) instead of emojis.
- Strict `prefers-reduced-motion: reduce` support and clean `@media print` report formatting.
