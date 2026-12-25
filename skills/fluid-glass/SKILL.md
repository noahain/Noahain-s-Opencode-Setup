---
name: fluid-glass
description: Use when building, tuning, or debugging glassmorphism / liquid glass surfaces — backdrop-filter materials, SVG or shader refraction and displacement maps, specular rims, frosted/liquid glass skins, glass fallbacks, glass performance, or reduced-transparency and contrast handling. Not for backend work.
---

# Fluid Glass

"Liquid glass" is a translucent surface that samples, blurs, saturates, and (optionally) bends what is behind it, with a bright specular rim along its edge. There are two legitimate implementations:

1. **Real refraction** — backdrop pixels are displaced near the edge by a lens shader (Android AGSL) or an SVG `feDisplacementMap` driven by a generated displacement map in CSS `backdrop-filter` (Chromium/WebView2/Firefox).
2. **CSS approximation** — translucent tint + `backdrop-filter: blur() saturate()` + gradient sheen + inset specular shadows. No displacement; works wherever `backdrop-filter` works.

Both use the same ingredient model. Pick real refraction only for small floating surfaces where the platform supports it and you keep a frost fallback; otherwise ship the CSS approximation.

Reference implementations: Monoloth `frontend/src/liquid-glass.ts` (SVG displacement + lifecycle), `frontend/skins.css` (glass/frosted material tokens), `frontend/src/liquid-glass.test.ts`; BitChord docs `liquid-glass.md` (Android shader reference + web recipes).

## What the effect is made of

| Ingredient | Android reference (real) | Web / TypeScript + CSS |
|---|---|---|
| Backdrop capture | App UI recorded into a `GraphicsLayer` every frame (opaque: window background + content) | Browser composites `backdrop-filter` automatically |
| Vibrancy | Colour matrix saturation ×1.5 | `saturate(170%)` |
| Blur | `BlurEffect`, 8dp at ⅓ resolution | `blur(4px)` liquid / `16–24px` frosted/panels |
| Lens refraction | AGSL runtime shader, SDF-based edge displacement (24dp height / 24dp amount) | SVG `feDisplacementMap` over a generated SDF displacement map |
| Chromatic dispersion | 7-tap channel split, zero on axes, strongest at corners | Optional per-channel displacement (expensive) |
| Specular rim | Highlight shader: white, 45°, falloff 1, additive | Inset `box-shadow` at 0.5px + top gradient/glow |
| Tint + shadow | Theme tint at 40% alpha + drop shadow | Translucent tint + `box-shadow` |

## Starting parameters

| Parameter | Android reference | Web starting point |
|---|---|---|
| Tint alpha | 0.40 theme-tinted | 0.04–0.15 near-clear (`--skin-liquid-tint: color-mix(in srgb, var(--c-ink) 6%, transparent)`) |
| Saturation | 150% | 170% |
| Blur | 8dp @ ⅓ res | 4px small surfaces (`glass`), 24px overlay frost (`frosted`), 16px panels |
| Refraction height | 24dp | 24px, clamped to half the smaller dimension |
| Refraction amount | 24dp (passed negative) | 24px (`feDisplacementMap scale = 2 × amount`) |
| Depth effect | 1 | 1 |
| Rim highlight | White 50%, 45°, falloff 1 | `inset 0 0.5px 0 white/45%`, `inset 0 -0.5px 0 black/5%` |
| Displacement map | shader per frame | CSS-px size generated once per size/radius; Monoloth caches at 0.5 scale |

## Implementation A — CSS approximation

```css
:root {
  --liquid-glass-tint: #0000000a;            /* light */
}
:root[data-theme="dark"] {
  --liquid-glass-tint: #ffffff0f;            /* dark */
}
@media (prefers-contrast: more) {
  :root { --liquid-glass-tint: #f2f2f2; }    /* opaque: drop translucency */
  :root[data-theme="dark"] { --liquid-glass-tint: #0e0e0e; }
}

.liquid-glass {
  position: relative;
  background-color: var(--liquid-glass-tint);
  background-image: linear-gradient(180deg,
    color-mix(in srgb, #fff 7%, transparent),
    color-mix(in srgb, #fff 1%, transparent) 45%,
    transparent);
  backdrop-filter: blur(4px) saturate(170%) brightness(1.04);
  box-shadow:
    inset 0 0.5px 0 color-mix(in srgb, #fff 45%, transparent),
    inset 0 -0.5px 0 color-mix(in srgb, #000 5%, transparent),
    0 4px 14px color-mix(in srgb, #000 20%, transparent);
}

.liquid-glass::before {           /* soft glow pooling at the top edge */
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(120% 70% at 50% -20%,
    color-mix(in srgb, #fff 14%, transparent), transparent 60%);
  opacity: 0.45;
}
```

Token mapping note: this generic snippet uses `data-theme="dark"` and `--liquid-glass-tint`, which come from the BitChord doc. Monoloth has no `data-theme` attribute; its equivalent is `--skin-liquid-tint: color-mix(in srgb, var(--c-ink) 6%, transparent)` applied under `[data-skin="glass"]`/`[data-skin="frosted"]` with palettes keyed by `data-colors`. Map the names when moving between the two.

Honest limit: no displacement or dispersion — on busy backgrounds this reads as frosted glass, not lens glass. Stronger siblings:

- **Pill glass:** `backdrop-filter: saturate(220%) blur(16px)` + 0.5px inner-stroke ring via `::after` with four inset shadows — player pills, sidebars.
- **Material glass:** theme translucent background + `saturate(220%) blur(16px)` — large panels.

## Implementation B — real refraction with SVG displacement

`backdrop-filter` accepts an SVG filter reference in Chromium/WebView2 and Firefox (Safari drops the declaration and keeps the CSS fallback underneath). TypeScript's job is generating the displacement map once per element size/radius.

### 1. Generate the displacement map

Core math (full typed implementation with canvas/data-URI + caching in `references/refraction.md`):

```ts
// Rounded-rect SDF + gradient
function sdRoundedRect(x, y, halfW, halfH, radius) {
  const cx = Math.abs(x) - (halfW - radius);
  const cy = Math.abs(y) - (halfH - radius);
  return Math.hypot(Math.max(cx, 0), Math.max(cy, 0)) + Math.min(Math.max(cx, cy), 0) - radius;
}
// circleMap(x) = 1 - sqrt(1 - x*x): max displacement at the rim, 0 inside
// In the band 0 < -sd < refractionHeight:
//   profile = circleMap(1 - (-sd) / refractionHeight)
//   grad = normalize(gradSdRoundedRect(...) + depthEffect * normalize(centeredCoord))
//   shift = -profile * amount * grad           // negative: sample inward at rim
// R encodes x-shift, G encodes y-shift: 128 + 127 * (shift / amount), B = 128, A = 255
```

Encoding contract: `+amount` → 255, `-amount` → ~0, so `feDisplacementMap scale` must be `2 × amount` (browser displacement = `scale × (channel/255 − 0.5)`). Same filter order as Android: **saturate → blur → brightness → displacement** (blur the backdrop, then bend it).

### 2. Wire it into an element

- Build one hidden `<svg width="0" height="0" aria-hidden>` host with `<defs>` appended to `body`; one `<filter>` per element with `filterUnits="userSpaceOnUse" x="0" y="0" width={w} height={h} color-interpolation-filters="sRGB"`.
- `<feImage href={dataUri} x="0" y="0" width={w} height={h} preserveAspectRatio="none" result="map">` + `<feDisplacementMap in="SourceGraphic" in2="map" scale={amount*2} xChannelSelector="R" yChannelSelector="G">`.
- Base style has the CSS frost fallback; layer the real filter inline: `backdrop-filter: saturate(170%) blur(4px) brightness(1.04) url(#filterId)`. Engines that don't support SVG backdrop filters drop this declaration and keep the base style.
- Keep the element's actual computed corner radius in sync: read `border-top-left-radius` (treat `%` as `min(w,h)/2`, fallback `min(22, min(w,h)/2)`), clamp `refractionHeight` to half the smaller dimension.
- Map dimensions use CSS pixels, not device pixels. Monoloth generates at `MAP_SCALE = 0.5` and scales `radius`, `amount`, `refractionHeight` by the same factor; passes `amount: 24`, `refractionHeight: 24`, `depthEffect: 1`. `feDisplacementMap scale` remains `2 × amount` because the encoded ratio `shift / amount` is scale-invariant.
- Regenerate only on `ResizeObserver` (rAF-coalesced to one refresh per frame), not per frame. Cache data URIs in an LRU keyed by rounded width/height/radius/amount/height/depth (`MAP_CACHE_LIMIT = 16`, values rounded to 2 decimals).
- `enhanceLiquidGlass(el, options)` in Monoloth: applies only while `data-skin` is `glass` or `frosted`, and not under `(prefers-reduced-transparency: reduce)` or `(prefers-contrast: more)`. Listens to both media-query `change` events and a custom `monolith:themechange` window event; clears inline `backdrop-filter`/`-webkit-backdrop-filter` otherwise. Blur defaults: `4` for `glass`, `24` for `frosted`, override via options. `installLiquidGlassDialogs()` enhances `dialog.modal, dialog.palette`.
- Cleanup must be total: disconnect observer, cancel pending rAF, remove listeners, remove the filter element from `<defs>`, clear inline styles. Return an idempotent cleanup function.

### Optional chromatic aberration

Not implemented in Monoloth; only add it after profiling core refraction. Split the backdrop into R/G/B (`feColorMatrix`), displace copies with slightly different scales (×1.08 / ×1.0 / ×0.92), recombine with `feBlend mode="screen"`/`feComposite` arithmetic. Triples filter cost and is the first thing to drop when profiling (Android's own performance mode does exactly this). Android's true dispersion weights fringe by `(x·y)/(halfW·halfH)` so it appears only at corners/diagonals. A concrete filter-graph sketch is in `references/refraction.md`.

## Where glass belongs

**Floating surfaces:** menus, dialogs, command palette, toasts, tooltips, player pills, popovers, floating toolbars/sidebars. Not content cards, not text-heavy panes without an opaque fallback, and avoid full-window glass on scrolling web pages. A Tauri/desktop shell is the sanctioned exception: Monoloth gives the whole `.app` window a `--skin-window-backdrop` (blur 20px/51px saturate 1.7) because the app's own panes/background are composited beneath it as a shell material, not scrolled content behind a web card — keep that blur modest and still test scroll performance. In Monoloth's glass/frosted skins:

- Panes stay translucent so the user's Behind background shows through (`--surface-pane: color-mix(in srgb, var(--c-pane) 55%, transparent)`); sidebar/stage use `--skin-liquid-tint`; surfaces/menus/dialogs reuse the tint.
- Window backdrop: `glass` = `blur(20px) saturate(1.7)`; `frosted` = `blur(51px) saturate(1.7)`.
- Overlay backdrop: `glass` = `blur(4px) saturate(170%) brightness(1.04)`; `frosted` = `blur(24px) saturate(170%) brightness(1.04)`.
- Sheen (`--skin-overlay-sheen`): radial top glow (white 6% → transparent 60%) + vertical gradient (white 7% → white 1% at 45% → transparent).
- Specular (`--skin-specular`): `inset 0 0.5px 0 white/45%`, `inset 0 -0.5px 0 black/5%`; shadow `0 4px 14px rgb(0 0 0 / 0.2)`.
- Apply `--skin-overlay-backdrop` to `.ws-menu, .new-menu, .toast, .tip` and (with specular + shadow) to `dialog.modal, dialog.palette`; scrim `dialog.palette::backdrop` = `rgb(0 0 0 / 0.35)`.
- Apply the JS refraction enhancement only **after** a menu/dialog morph settles (resizing a filtered surface every frame is expensive and clipped); Monoloth calls `enhanceLiquidGlass` in the menu fusion `onSettle`.
- Glass inside a glass dialog needs a more opaque menu fill (Monoloth gives `.font-menu` `color-mix(c-overlay 86%, transparent)`).

## Performance rules

- **Small surfaces only.** `backdrop-filter` reprocesses every frame content scrolls underneath. Pills, menus, bars, toolbars: fine. Full-window glass over a scrolling page: jank. A desktop shell window backdrop (Monoloth's `.app` skin) is the exception — keep its blur modest and measure on low-end GPUs.
- Generate maps at CSS-pixel size (Monoloth half-res); the map is a smooth gradient. Regenerate on `ResizeObserver` only, debounced/rAF-coalesced.
- Never animate `scale` per frame on a refracting surface (that means regenerating or resampling the map). Animate `opacity`/`transform` of the surface instead.
- Keep a frost fallback: blur + saturate, no `url()`. Drop dispersion first, displacement second.
- Watch nested backdrop roots: an element with `backdrop-filter` becomes a backdrop root, so glass *inside* it samples the already-filtered backdrop, not the page. Put the glass layer as a sibling/`::before` behind content where possible.
- Fewer simultaneous glass layers; reuse cached map URIs; clear filters/styles when the skin isn't glass (so solid/transparent skins pay nothing).
- Android reference knob: record backdrop at ⅓ scale (9× fewer pixels through colour matrix + blur + shader) when up to six glass surfaces exist.

## Fallbacks and accessibility

| Browser | `backdrop-filter` blur/saturate | `backdrop-filter: url(#svg)` |
|---|---|---|
| Chrome / Edge / WebView2 (Tauri) | Yes | Yes — verify in the target WebView2 build |
| Firefox | Yes | Yes |
| Safari | Yes (`-webkit-` prefix historically) | No — drops declaration, keeps plain CSS frost |

- **Pattern:** declare the CSS approximation as the base style; layer the `url()` declaration over it. Unsupported engines drop the unknown value and keep the base.
- **`prefers-contrast: more`:** make glass opaque, drop backdrop filters and sheens, deepen labels/dividers. Monoloth's skins block does this via `--skin-window-backdrop: none`, `--skin-overlay-backdrop: none`, `--skin-specular: transparent`, `--skin-overlay-sheen: none`, `--menu-bg/--surface-overlay/--surface-bg/--skin-dialog-bg: var(--c-overlay)`.
- **`prefers-reduced-transparency: reduce`:** every skin falls back to solid tokens (`--surface-*: var(--c-*)`, sidebar/stage = canvas, no window/overlay backdrop, no sheen/texture/panel/chrome shadows, no specular); `dialog::backdrop` and glass `.tip`/`.browser__card` lose backdrop-filter. JS glass listens to this media query and clears inline filters.
- **Text over glass:** icons/labels should be pure black or white picked by theme luminance, not mid greys that sit unpredictably over arbitrary artwork. Text-heavy surfaces need an opaque fallback or a solid-fill setting (Android's "reduce dynamic blur" = solid fill + 0.5dp white-10% hairline, backdrop recording stops entirely).
- **Android gates for reference:** API < 31 no glass; API 31–32 blur/vibrancy only, no lens; performance mode drops lens (blur 16dp @ ¼ res, rim/tint/shadow unchanged); lightweight variant = tint + rim + hairline with zero capture for small controls on flat backgrounds.

## Tuning & testing checklist

- [ ] Glass shows on floating surfaces only; content panes stay flat/opaque or clearly skin-driven.
- [ ] Frost fallback renders legibly with the `url()` layer dropped (Safari/unsupported).
- [ ] Scroll content behind the surface: displacement tracks, no tearing; corners stay aligned through resize.
- [ ] Check all four corners for clipping at the filter region edge and radius mismatch (pill `%` radius handled).
- [ ] Light/dark/all colour sets, `prefers-contrast: more`, `prefers-reduced-transparency: reduce`, forced-colours mode.
- [ ] Packaged WebView2 build, not just a browser tab; low-power/integrated GPU scroll jank compared with frost fallback.
- [ ] Cleanup: remove element/change skin or theme → no leftover inline filter, SVG filter node, observer, or listener.
- [ ] Map cache bounded (LRU ~16) and maps generated at CSS-pixel/half resolution, not per frame.

## Common mistakes

- Copying the GPL/Android glue code directly — check licences (vendored backdrop Apache-2.0; Echo glue GPL-3.0); reimplement the documented math instead.
- Forgetting the `2 × amount` scale or off-by-128 channel encoding (mid-grey must be neutral).
- Applying `blur` after displacement or omitting `color-interpolation-filters="sRGB"` (wrong colours/edges).
- Putting glass on content cards or on full-window backgrounds of a scrolling web page (desktop shell window backdrop like Monoloth's `--skin-window-backdrop` is the intended exception); nesting glass inside a backdrop root and expecting it to sample the page.
- Generating a separate map per element every frame; regenerating on scroll; animating scale.
- Applying refraction during a resizing morph; adding filters without a settle/cleanup path.
- Forgetting reduced transparency/contrast in JS (inline `backdrop-filter` overrides CSS), or leaving inline styles after switching to solid skin.
- Text in theme greys over arbitrary artwork; no opaque fallback under increased contrast.

## References

- `references/refraction.md` — full displacement-map math, canvas/data-URI generation, Monoloth `liquid-glass.ts` structure, filter wiring, cache/lifecycle details.
- `references/materials.md` — CSS approximation code, skin token blocks (glass/frosted and siblings), Android shader details, browser support, performance and accessibility notes.
- Monoloth: `frontend/src/liquid-glass.ts` (`sdRoundedRect`, `gradSdRoundedRect`, `circleMap`, `buildDisplacementPixels`, `enhanceLiquidGlass`, `installLiquidGlassDialogs`), `frontend/skins.css`, `frontend/tokens.css`, `frontend/src/liquid-glass.test.ts`, `frontend/skins.test.cjs`.
