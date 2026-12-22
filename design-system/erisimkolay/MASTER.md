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

## Logo
- **Idea:** the check mark is also a person with raised arms; the yellow dot (`#FFD34D`) is the head. White mark on an accent-blue rounded square, wordmark "Erişim" in `--brand` and "Kolay" in `--accent`. No version number next to it.
- **Motion:** once on load (square grows, mark draws, head drops in, about 1.3 s); a short jump on hover and keyboard focus. Off under `prefers-reduced-motion`.
- The same drawing is used in the page headers (`svg.logo`), `favicon.svg` and `og-gorsel.png`; change all of them together.

## Page Rhythm and Components
- **Sections are not all boxes.** Order on the landing page: hero with grid, full-width subtle band (`.nasil-bant`, three steps), boxed scan report (`#scan-section`), unboxed tool rows (`.bolum`, `.arac`), tinted bookmarklet block, one two-column code box (`.code-grid`), unboxed history. Only the report and the code tool keep a border.
- **Empty states show an example.** `#bos-durum` (sample finding) and `.kod-bos` disappear through CSS as soon as results or a loading state exist. Samples are labelled as samples and never printed.
- **Finding card (`.finding.bulgu`):** header tinted in the severity colour with icon and badges, then why/how text, the first location, collapsed further locations, wrong/right code, and WCAG / Ministry references at the bottom. Screenshots up to 520px sit beside the text; wider ones go below at full size so they stay readable.
- **Decorative motion ends within 5 seconds** and stops in its final state (WCAG 2.2.2). Only the loading indicator may loop.
- **Waiting screen (`#bekle`, `bekleme.js`):** a cyan laser sweeps down over the page being scanned. In the full version the picture, the red problem frames, the stage list and the problem count are real and come from the server (`/api/durum`, fed by the `ilerleme` callback in `scanner.cjs`); before the first picture, and in the web version, a sketched page is shown. Never show an invented percentage. The loop has a stop button (WCAG 2.2.2); under `prefers-reduced-motion` there is no laser, only the picture and the frames.
- **Overflowing tables** become focusable regions through `kaydirilabilir()` in `ortak.js` (WCAG 2.1.1).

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
