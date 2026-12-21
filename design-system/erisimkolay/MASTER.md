# ErişimKolay Design System (Master)

Synthesized from `anthropics/skills` (`frontend-design`) and `nextlevelbuilder/ui-ux-pro-max-skill` (`Accessible & Ethical` + `Accessibility First`).

## Aesthetic Direction
- **Identity (since 2026-12-22, user decision):** dark "technology product" look for a Turkish accessibility checker — calm, precise, one cyan accent, print stays white.
- **Allowed now:** dark hero with a faint grid and a single soft accent glow; one accent-coloured word in the headline (solid colour, not gradient); scroll-reveal and count-up motion — only via `hareket.js`, always disabled under `prefers-reduced-motion` and absent without JavaScript.
- **Still avoided:** gradient text, decorative blur bubbles, stacked glass cards, ALL-CAPS badges, emoji feature cards, pill-shaped gradient buttons, transparent borders (Windows high-contrast mode needs real borders).

## Color Tokens (dark theme, contrast measured on the worst surface `#1A2440`)
| Role | Hex | CSS Variable | Contrast |
|------|-----|--------------|----------|
| Canvas | `#0B1020` | `--bg` | |
| Surface | `#121A2E` | `--surface` | |
| Subtle surface | `#1A2440` | `--surface-subtle` | |
| Code surface | `#070B16` | `--surface-code` | |
| Decorative line | `#26324D` | `--border` | |
| Field border | `#5A6B90` | `--border-strong` | 3.25:1 (SC 1.4.11) |
| Primary ink | `#E8EDF7` | `--ink` | 13.05:1 |
| Secondary ink | `#C3CBE0` | `--ink-secondary` | 9.44:1 |
| Muted ink | `#9AA6C2` | `--ink-muted` | 6.28:1 |
| Headings | `#F1F5FD` | `--brand` | |
| Accent / focus ring | `#4CC9F0` | `--accent` | 7.97:1; text on accent `#04111F` 9.88:1 |
| Links | `#7FD6F5` | `--link` | 9.37:1 |
| Critical | `#FF8F8F` on `#2A1418` | `--crit` / `--crit-bg` | 7.9:1 |
| Serious | `#FFB37A` on `#2A1B10` | `--ser` / `--ser-bg` | 9.49:1 |
| Moderate | `#F2D36B` on `#262010` | `--mod` / `--mod-bg` | 11.03:1 |
| Minor | `#9CBCFF` on `#121E3A` | `--min` / `--min-bg` | 8.68:1 |
| Pass | `#6EE7A0` on `#0F2419` | `--ok` / `--ok-bg` | 10.57:1 |

Print (`@media print`) restores the previous light palette on `:root`, so every component prints dark-on-white.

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
