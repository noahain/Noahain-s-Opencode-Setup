---
name: fluid-system
description: Use when defining, refactoring, or theming a design-token system for a UI in the fluid / Monoloth / BitChord design system — semantic colour aliases and derived alpha ladders, palettes/colour sets, skins as material hook bundles, typography/space/radius/z scales, motion token remapping, data-attribute theme switching, custom theme packs, or reduced-motion/transparency/contrast overrides. Not for utility-CSS theme configs (Tailwind theme, Material/Chakra theming), CSS fluid layout/typography (clamp(), grid), or backend work.
---

# Fluid System

The visual system is three independent axes layered over one token architecture:

| Axis | Hook | Owns |
|---|---|---|
| **Colour set / palette** | `data-colors="graphite|clay|cupertino|dragon|nightfall|fjord|kiln|harbor|espresso|<custom>"` | Raw `--c-*` colours; everything else derives from them |
| **Skin / material** | `data-skin="solid|transparent|acrylic|aero|glass|frosted"` | Opacity, blur, sheen, texture, edges, shadows, indicators (`--skin-*` hooks + semantic overrides) |
| **Motion regime** | `data-motion="fluid|legacy"` | Remaps semantic motion aliases onto spring tokens; legacy stays untouched |

Plus typography, spacing, radii, sizing, and z-index tokens. All attributes live on `document.documentElement`; `theme.ts` applies them and dispatches `monolith:themechange` (glass listeners refresh/clear their inline filters). Components read semantic tokens and `--skin-*` hooks only — they never branch on the active skin or palette.

Reference implementation: Monoloth `frontend/colors.css`, `frontend/tokens.css`, `frontend/skins.css`, `frontend/src/theme.ts`, `frontend/src/liquid-glass.ts`, `frontend/src/fonts.ts` / `font-picker.ts` (custom fonts), `frontend/src/extensions.ts` / `extension-services.ts` (theme/surface packs). Tests: `theme.test.ts`, `skins.test.cjs`, `motion.test.ts`, `liquid-glass.test.ts`.

## Layer architecture (copy this structure)

```css
/* 1. colors.css — raw palette per set + derived ladders shared by every set */
:root {
  --c-ink: #ffffff; --c-canvas: #1b1a19; --c-pane: #202020; --c-raised: #262626;
  --c-overlay: #353535; --c-sunken: #141414;
  --c-accent: #746e87; --c-accent-green: #8ca38e; --c-accent-red: #b57a7a;
  --c-accent-warning: #c2a06e; --c-accent-blue: #7e93ad;
  --c-accent-contrast: #f4f4f3; --c-shadow-color: rgb(0 0 0 / .5); --c-backdrop: rgb(0 0 0 / .58);

  /* derived — follow any set automatically */
  --c-fg-strong: var(--c-ink);
  --c-fg: color-mix(in srgb, var(--c-ink) 92%, transparent);
  --c-fg-body: color-mix(in srgb, var(--c-ink) 64%, transparent);
  --c-fg-muted: color-mix(in srgb, var(--c-ink) 48%, transparent);
  --c-fg-faint: color-mix(in srgb, var(--c-ink) 40%, transparent);
  --c-fg-disabled: color-mix(in srgb, var(--c-ink) 20%, transparent);
  --c-fill-subtle: color-mix(in srgb, var(--c-ink) 3%, transparent);
  /* fills 5/8/11%; lines 5/7/10/15/22%; accent hover 85% toward ink; pressed 85% toward black;
     accent text 70% toward ink; tint 16% */
}
[data-colors="clay"] { /* re-declares raw --c-* values + contrast/shadow/backdrop only */ }

/* 2. tokens.css — semantic aliases + skin hooks + type/space/radius/sizing/motion/layers */
:root {
  --surface-canvas: var(--c-canvas); /* pane, raised, overlay, sunken */
  --fill-subtle: var(--c-fill-subtle); /* fill, hover, active */
  --line-faint: var(--c-line-faint); /* subtle, default, strong, emphasis */
  --fg-strong: var(--c-fg-strong); /* fg, body, muted, faint, disabled */
  --accent: var(--c-accent); /* hover, pressed, text, contrast, tint */
  --chrome-bg: var(--surface-canvas); --sidebar-bg: var(--chrome-bg); --stage-bg: var(--chrome-bg);
  --surface-bg: var(--surface-overlay); --surface-line: var(--line-default);
  --surface-shadow: 0 16px 40px var(--c-shadow-color);
  --menu-bg: var(--surface-overlay); --menu-line: var(--line-default);
  --skin-window-backdrop: none; --skin-overlay-backdrop: none; /* --skin-* hooks default to none/transparent */
  /* type, space, radius, sizing, motion, z tokens ... */
}
[data-motion="fluid"] {
  --ease-spring: var(--spring-hero); --ease-in-out: var(--spring-soft);
  --ease-out: var(--ease-out-panel); --dur-overlay: var(--duration-panel); --dur-exit: 180ms;
}

/* 3. skins.css — each skin overrides semantic tokens + --skin-* hooks; scoped extras only if unavoidable */
[data-skin="solid"] { /* everything off */ }
[data-skin="glass"], [data-skin="frosted"] { /* translucent surfaces + glass hooks */ }
```

Rules that keep the layers honest:
- **Raw → semantic → component.** `colors.css` owns literal hex/rgb values, `tokens.css` owns aliases/structure, `skins.css` owns materials, component CSS owns layout only via `var()`. Monoloth's `components.css` header states the ideal: *"Every value here is a var(). No literals. If a style needs a value that has no token, add the token — do not inline it."* The fluid-motion blocks in that file still contain literal durations/rgb glass shadows — treat the header as direction and tokenize new values rather than copying the violations.
- **Custom sets only declare raw values.** Derived ladders/tints/hover states follow via `color-mix`. Built-in curated accent states for Graphite are scoped to `[data-colors="graphite"], :root:not([data-colors])` so exact curated values never leak into custom sets.
- **Custom colour sets are generated at runtime** (`theme.ts::ruleFor`): `[data-colors="<id>"] { color-scheme: <light|dark>; --c-ink: …; --c-canvas: …; …; --c-accent-contrast: <contrastText(accent)>; --c-shadow-color: …; --c-backdrop: … }`. Mode is chosen by canvas luminance (> 0.4 = light); contrast text picks `#f4f4f3` or `#141414` by whichever ratio is higher; shadow/backdrop alphas differ for light vs dark. Validation normalizes hex/rgb(a) per key (`COLOR_KEYS`: ink, canvas, pane, raised, overlay, sunken, accent, green, red, warning, blue).
- **Skins override semantic tokens** (surfaces/fills/lines/surface-bg/menu-bg/surface-line/menu-line/surface-shadow/backdrop-bg/blur-overlay/`--skin-dialog-*`, `--skin-tab-indicator`, `--skin-seg-indicator`, `--skin-liquid-tint`) and **hooks** (`--skin-window-backdrop`, `--skin-overlay-backdrop`, sheens/textures/glows/shadows/highlights/specular/text-halo/button-* /window-controls-*). Components consume hooks in shared selectors (e.g. `.ws-menu, .new-menu, .toast, .tip { backdrop-filter: var(--skin-overlay-backdrop); background-image: var(--skin-overlay-sheen); }`), so new skins work without touching components. Skin-specific component rules stay scoped under `[data-skin="x"]` only for genuinely new material details (aero's glossy window controls, glass nested-menu opacity).
- **Floating surfaces read floating tokens** (`--menu-bg`, `--menu-line`, `--surface-shadow`, `--skin-overlay-backdrop`, `--skin-overlay-sheen`, `--skin-specular`) so every skin/extension follows.

## Skin catalogue

| Skin | Material | Key hooks |
|---|---|---|
| `solid` | Opaque, flat; default look | All `--skin-*` none/transparent; indicators = `--fill-active` |
| `transparent` | Solid surfaces at reduced opacity, no blur | Sidebar/stage `color-mix(canvas 62%, transparent)`, panes 68%, overlays 94–97%; ink 8% edge |
| `acrylic` | Mica-style wallpaper tint, soft blur, grain | Window `blur(34px) saturate(1.1)`, overlay `blur(24px) saturate(1.1)`; SVG `feTurbulence` grain data-URI at 0.035; top sheen 4%; edge ink 9%; panel shadow `0 8px 24px rgb(0 0 0 / .18)`; surface-shadow `0 25px 58px .35, 0 0 16px .22` |
| `aero` | Vista glass: vivid accent-derived HSL surfaces, gloss, streaks, capsule window controls, glossy pill primary buttons, text halo | Window/overlay `blur(18px) saturate(1.9)`, multi-layer chrome sheen + repeating streak texture, panel highlight ring/inset glow, `--skin-text-halo`, button sheen/streak/glow, window-control gradients, indicator gradients; surfaces tinted via `hsl(from var(--c-accent) …)`; `--w-trail: 216px`, `--blur-overlay: 8px` |
| `glass` | Pure liquid glass floating surfaces over translucent panes | Shared block with `frosted`: `--skin-liquid-tint: color-mix(ink 6%, transparent)`, panes `color-mix(pane 55%)`, raised 52%, overlays/menus/dialogs = tint, surface-shadow `0 4px 14px rgb(0 0 0 / .2)`, backdrop `rgb(0 0 0 / .4)`; window backdrop `blur(20px) saturate(1.7)`, overlay `blur(4px) saturate(170%) brightness(1.04)`; radial+linear overlay sheen; specular insets white45%/black5%; JS refraction enhancement (`fluid-glass`) |
| `frosted` | Same glass skin, heavier blur | Overrides window backdrop `blur(51px) saturate(1.7)` and overlay `blur(24px) saturate(170%) brightness(1.04)`; JS glass uses default blur 24 instead of 4 |

Skin picker swatches in `skins.css` mirror each skin's material over `--skin-preview-bg` (a preview-only hook the swatch container can set; falls back to `--swatch-backdrop`, the light/dark preview gradient). Extension theme packs (`ExtensionTheme`) select a base skin and supply a stylesheet URL; `theme.ts::setExtensionTheme` sets the extension id, sets `state.skin = theme.base`, commits attributes/stylesheet, and leaves `motion` untouched; surface themes capture `readSurfaceTheme()` = palette + resolved root CSS variables + skin + motion.

## Accessibility baked into tokens

- `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: var(--focus-ring-offset); }` where `--focus-ring: color-mix(in srgb, var(--c-accent) 60%, transparent)`.
- `prefers-reduced-motion: reduce`: global `animation-duration/transition-duration: 0.01ms !important`, `animation-iteration-count: 1 !important`, `scroll-behavior: auto !important` (include `dialog::backdrop`); JS guards for WAAPI/drag lenses/loops (`fluid-motion`).
- `prefers-reduced-transparency: reduce`: every `[data-skin]` reverts to solid tokens (`--surface-*: var(--c-*)`, sidebar/stage = canvas, overlays = `--c-overlay`, line colors default, fills raw); clears `--skin-window-backdrop`, `--skin-overlay-backdrop`, sheens, texture, panel/chrome shadows, specular; removes backdrop-filter from `dialog::backdrop` and glass `.tip`/`.browser__card`. JS glass listens to this and clears inline filters.
- `prefers-contrast: more`: glass/frosted skins go opaque (`--skin-window-backdrop: none`, `--skin-overlay-backdrop: none`, `--skin-specular: transparent`, `--skin-overlay-sheen: none`, `--menu-bg/--surface-overlay/--surface-bg/--skin-dialog-bg: var(--c-overlay)`); glass `.tip`/`.browser__card` lose backdrop-filter. In the Apple-inspired reference, label alphas deepen and dividers strengthen; glass becomes `#f2f2f2`/`#0e0e0e`.
- Each colour set declares `color-scheme: dark|light` so native controls (color picker, select, scrollbars) match.
- Don't gate features behind `prefers-reduced-motion: no-preference` — current Monoloth CSS has no such query (that was the stale DESIGN-era approach). The global `reduce` collapse plus JS guards cover motion; static colour/shadow transitions are already collapsed under reduce.

## Typography, spacing, shape, layers (quick reference)

- **Fonts (Monoloth):** `--font-display 'Bricolage Grotesk', 'Helvetica Neue', 'TeX Gyre Heros', Helvetica, Arial, sans-serif`; `--font-sans` Helvetica Neue stack; `--font-serif 'Junicode', Georgia, serif`; `--font-mono 'JetBrains Mono', monospace`. Weights 400/500/600/700. Users can import custom fonts (Settings → App/Terminal/Agent font selectors); keep token indirection so font changes are one assignment.
- **Type sizes:** `--fs-2xs .5625rem` (9px), `--fs-xs .625rem` (10), `--fs-sm .6875rem` (11), `--fs-md .75rem` (12), `--fs-lg .8125rem` (13), `--fs-xl .9375rem` (15), `--fs-display 4rem` (64). Line heights `--lh-tight 1.2`, `--lh-body 1.55`; tracking `--track-wide .01em`, `--track-wider .02em`, `--track-brand .06em`. (BitChord/Apple-inspired scale: 10–34px, DM Sans 400–800 — covered in the `fluid-taste` skill.)
- **Space (4px base):** xs .25rem, sm .5rem, md .75rem, lg 1rem, xl 1.25rem, 2xl 1.5rem, 3xl 2rem; `--gap-tooltip 6px`, `--offset-palette 12vh`.
- **Radii:** sm 6px, md 10px, lg 16px, xl 26px (dialogs/modals), menu 12px, pill 999px.
- **Sizing:** titlebar 34, control 26, control-lg 32, search 38, row 24, sidebar-head 30, seg-item 24, indent 12, tab 88–190, sash 12, chip 16/220 max, rule 14, sidebar 264, switch 62×28 (knob 38×24, glass 50×34, travel 20), slider 28 (track 12, handle 38×24, lens 50×34), tab-action 14, gutter 34, menu 268 (sm 200), font picker 190 / menu 248×360, whats-new 520, modal 680, palette 560, tooltip 260, toast 320, trail 197, preview 420, chart 120, caret 7, scrollbar 8, dot 4, icons 10/13/15/18.
- **Layers:** `--z-sticky 100`, `--z-chrome 200`, `--z-overlay 1000`, `--z-modal 2000`, `--z-tooltip 3000`. Use semantic layers, never incrementing ad-hoc numbers.
- **Motion:** legacy tokens in `:root` (`--dur-fast 100ms`, `--dur 150ms`, `--dur-popover 120ms`, `--dur-slow 250ms`, `--dur-layout 180ms`, `--dur-structural 160ms`, `--dur-overlay 160ms`, `--dur-exit 100ms`, `--delay-tooltip 700ms`, `--delay-submenu 120ms`, `--dur-caret 1.1s`; `--ease`, `--ease-out`, `--ease-in-out`, `--ease-spring`; `--lift-popover -4px`) + fluid block in `[data-motion="fluid"]`. Exact spring strings/remap/generators are included in `references/tokens.md` (and expanded in the `fluid-motion` skill).

## Adding a colour set / skin / motion mode

1. **New colour set:** define raw `--c-*` values for all 11 keys + `--c-accent-contrast`, `--c-shadow-color`, `--c-backdrop`, `color-scheme`; let the derived ladder compute itself; check accent hover/pressed/active states and contrast on canvas/pane/overlay. Don't override derived tokens unless the set genuinely needs a curated exception (then scope it to that set id).
2. **New skin:** write one `[data-skin="id"]` block that overrides semantic surfaces/lines/fills/shadows + `--skin-*` hooks; add shared component hook consumption if a new hook is needed; add scoped `[data-skin="id"] .component` rules only for new material details; add a picker swatch; include it in the `prefers-contrast`/`prefers-reduced-transparency` behaviour; include the id in `SkinId` and SKINS list.
3. **New motion mode:** baseline stays in `:root`; new mode remaps semantic aliases in its own `[data-motion="…"]` block; JS gates with `motionMode()`; CSS gates with the attribute; keep reduced-motion collapse universal.
4. **Theme switching:** set attributes on `documentElement`; dispatch `monolith:themechange` for JS listeners (glass); persist state; never leave stale inline styles after a switch.

## Adoption checklist (other projects)

- [ ] Copy the layer structure, not just hex values: raw palette → semantic aliases → skin hooks → component CSS.
- [ ] Swap the accent family (base, hover, pressed, text, contrast, selection/focus tint) and keep the alpha ladder brand-agnostic.
- [ ] Keep the type scale/line-heights; map to your font's weights; keep single-line ellipsis rule.
- [ ] Replace literal values in components with semantic tokens; add missing tokens rather than inlining.
- [ ] Add reduced-motion, reduced-transparency, increased-contrast, and `color-scheme` handling.
- [ ] Test matrix: skins × colour sets × {plain, tinted/artwork} × {normal, increased contrast, reduced transparency}; check legibility on lightest/darkest palettes and artwork.

## Common mistakes

- Theme logic branching in components (`if skin === glass`) instead of token/hook overrides; stale body-class theming (Monoloth `DESIGN.md`/`CLAUDE.md` describe a removed v2 body-class/CTA system — current truth is `data-skin`/`data-colors`/`data-motion` + tokens.css/colors.css/skins.css).
- Hardcoded hex/rgba, radii, shadows, durations in component CSS; same value drifting across components.
- Custom colour sets overriding derived tokens or inheriting Graphite's curated accent states by accident.
- Skins overriding component layout instead of semantic tokens; components not reading floating-surface hooks so glass/aero break menus/dialogs.
- Overriding legacy tokens directly for fluid motion instead of gating/remapping under `[data-motion="fluid"]`.
- Arbitrary z-index increments; forgetting `color-scheme`; missing `dialog::backdrop` in reduced-motion collapse; forgetting JS glass cleanup on theme/skin/media change.
- Z-index/radius/type tokens copied from stale docs instead of the repository's current files.

## References

- `references/tokens.md` — complete token tables: colour sets raw palettes, derived formulas, semantic aliases, skin hooks per skin, type/space/radius/sizing/z, motion tokens, `theme.ts` state/extension notes, accessibility overrides, file map.
- Related: `fluid-motion` (springs/tokens/recipes), `fluid-glass` (glass material/refraction), `fluid-components` (component mechanics), `fluid-taste` (principles/defaults).
- Monoloth reference files: `frontend/colors.css`, `frontend/tokens.css`, `frontend/skins.css`, `frontend/src/theme.ts`, `frontend/src/liquid-glass.ts`, `frontend/src/extensions.ts`, `frontend/src/extension-services.ts`, `frontend/src/fonts.ts`, `frontend/src/font-picker.ts`.
