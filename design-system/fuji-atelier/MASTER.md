# Design System — Fuji Atelier

Generated using `ui-ux-pro-max` (`--variance 7 --motion 8 --density 4`), adapted for a Vietnamese luxury Fujifilm camera & accessories boutique.

## Design Dials
- **Variance**: 7/10 — Balanced editorial asymmetry (dark cinematic bands alternating with crisp alabaster catalog grids).
- **Motion**: 8/10 — Smooth GSAP 3.13 + ScrollTrigger choreography (optical aperture reveal, scroll parallax, horizontal lens gallery via `containerAnimation`, Film Simulation live preview, `ScrollTrigger.batch()` reveals, magnetic CTAs).
- **Density**: 4/10 — Generous museum/gallery breathing room.

## Color Tokens
- `--color-primary`: `#1C1917` (Anodized Obsidian)
- `--color-on-primary`: `#FFFFFF`
- `--color-secondary`: `#44403C` (Warm Graphite)
- `--color-accent`: `#A16207` (Satin Brass Shutter — WCAG AA adjusted)
- `--color-fuji-green`: `#1E4D3B` (Classic Chrome authentic badge)
- `--color-bg`: `#FAFAF9` (Gallery Alabaster)
- `--color-bg-alt`: `#F2F0EC` (Warm Plinth)
- `--color-bg-dark`: `#111110` (Darkroom Canvas)
- `--color-surface`: `#FFFFFF`
- `--color-text`: `#0C0A09`
- `--color-text-muted`: `#475569` (≥ 4.5:1 on light backgrounds)
- `--color-border`: `#D6D3D1`
- `--color-danger`: `#DC2626`

## Typography (Full Vietnamese Diacritics)
- **Display / Editorial**: `Playfair Display` (400–700, tight tracking `-0.02em`)
- **UI / Body**: `Be Vietnam Pro` (300–700, line-height `1.6`)
- **Technical Specs**: `JetBrains Mono` (400–500, focal lengths, apertures, VND prices)

## Key UX & Accessibility Rules (`frontend-ui-engineering`)
- No emojis as UI icons; use crisp inline SVG icons (Lucide style, `stroke-width: 1.75`).
- Semantic HTML5 (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`, `<dialog>` / ARIA modal).
- Skip-to-content link, visible `:focus-visible` brass ring, Escape-to-close on all modals/drawers.
- `prefers-reduced-motion: reduce` disables GSAP timelines and renders final visible state immediately.
- Zero horizontal overflow at `375px`, `768px`, `1024px`, `1440px`.
