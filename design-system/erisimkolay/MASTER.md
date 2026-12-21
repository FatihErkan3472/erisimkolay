# ErişimKolay Design System (Master)

Synthesized from `anthropics/skills` (`frontend-design`) and `nextlevelbuilder/ui-ux-pro-max-skill` (`Accessible & Ethical` + `Accessibility First`).

## Aesthetic Direction
- **Identity (since 2026-12-22, user decision):** clean white "technology product" look for a Turkish accessibility checker: calm, precise, one blue accent. A dark theme was tried first; the user then asked for a white background.
- **Allowed now:** white hero with a faint grid and a single soft accent glow; one accent-coloured word in the headline (solid colour, not gradient); scroll-reveal and count-up motion, only via `hareket.js`, always disabled under `prefers-reduced-motion` and absent without JavaScript. Code editor and code samples stay dark (`--surface-code`) with hard-coded light text.
- **Still avoided:** gradient text, decorative blur bubbles, stacked glass cards, ALL-CAPS badges, emoji feature cards, pill-shaped gradient buttons, transparent borders (Windows high-contrast mode needs real borders).

## Color Tokens (light theme, contrast measured on the worst surface `#F1F5F9`)
| Role | Hex | CSS Variable | Contrast |
|------|-----|--------------|----------|
| Canvas / surface | `#FFFFFF` | `--bg` / `--surface` | |
| Subtle surface | `#F1F5F9` | `--surface-subtle` | |
| Code surface | `#0F172A` | `--surface-code` | code text `#F1F5F9` 16.3:1; editor bar `#CBD5E1` on `#1E293B` 9.85:1 |
| Decorative line | `#D5DDE7` | `--border` | |
| Field border | `#7A8AA0` | `--border-strong` | 3.21:1 (3.52:1 on white, SC 1.4.11) |
| Primary ink | `#0F172A` | `--ink` | 16.3:1 |
| Secondary ink | `#334155` | `--ink-secondary` | 9.45:1 |
| Muted ink | `#475569` | `--ink-muted` | 6.92:1 |
| Headings | `#0D2D4D` | `--brand` | 12.78:1 |
| Accent / links / focus ring | `#0B57D0` | `--accent` / `--link` | 5.83:1; white text on accent 6.39:1 |
| Critical | `#991B1B` on `#FEF2F2` | `--crit` / `--crit-bg` | 7.6:1 |
| Serious | `#9A3412` on `#FFF7ED` | `--ser` / `--ser-bg` | 6.88:1 |
| Moderate | `#854D0E` on `#FEFCE8` | `--mod` / `--mod-bg` | 6.62:1 |
| Minor | `#1E40AF` on `#EFF6FF` | `--min` / `--min-bg` | 8.01:1 |
| Pass | `#166534` on `#F0FDF4` | `--ok` / `--ok-bg` | 6.81:1 |
| Info | `#0C4A6E` on `#F0F9FF` | `--info` / `--info-bg` | 8.87:1 |

Print (`@media print`) keeps the light palette, so every component prints dark-on-white.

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
