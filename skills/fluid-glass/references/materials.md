# Glass materials reference

## CSS approximation

Base recipe (`liquid-glass.md`). Mapping note: this generic snippet uses `data-theme="dark"` and `--liquid-glass-tint`; Monoloth has no `data-theme` attribute — its equivalent is `--skin-liquid-tint` under `[data-skin="glass"]`/`[data-skin="frosted"]` with palettes keyed by `data-colors` (see the shared glass/frosted block below).

```css
:root { --liquid-glass-tint: #0000000a; }
:root[data-theme="dark"] { --liquid-glass-tint: #ffffff0f; }
@media (prefers-contrast: more) {
  :root { --liquid-glass-tint: #f2f2f2; }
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
.liquid-glass::before {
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

Variants:
- **Pill glass:** `backdrop-filter: saturate(220%) blur(16px)`, 0.5px inner-stroke ring via `::after` with four inset shadows.
- **Material glass:** theme-token translucent background + `saturate(220%) blur(16px)` for large panels.
- **Real refraction:** inline `backdrop-filter: saturate(170%) blur(4px) brightness(1.04) url(#id)` layered over the CSS fallback; SVG filter `feImage` + `feDisplacementMap` (`scale = 2×amount`, R=x, G=y).

## Monoloth liquid/frosted skin tokens (`skins.css`)

Shared block `[data-skin="glass"], [data-skin="frosted"]`:

```css
--surface-canvas: transparent;
--chrome-bg: transparent;
--sidebar-bg: var(--skin-liquid-tint);
--stage-bg: var(--skin-liquid-tint);
--surface-pane: color-mix(in srgb, var(--c-pane) 55%, transparent);
--surface-raised: color-mix(in srgb, var(--c-raised) 52%, transparent);
--skin-liquid-tint: color-mix(in srgb, var(--c-ink) 6%, transparent);
--surface-overlay: var(--skin-liquid-tint);
--surface-bg: var(--skin-liquid-tint);
--menu-bg: var(--skin-liquid-tint);
--surface-line: var(--line-default);
--menu-line: var(--line-default);
--surface-shadow: 0 4px 14px rgb(0 0 0 / 0.2);
--backdrop-bg: rgb(0 0 0 / 0.4);
--skin-dialog-bg: var(--skin-liquid-tint);
--skin-dialog-border: var(--line-default);
--skin-overlay-sheen:
  radial-gradient(120% 70% at 50% -20%, color-mix(in srgb, white 6%, transparent), transparent 60%),
  linear-gradient(to bottom,
    color-mix(in srgb, white 7%, transparent),
    color-mix(in srgb, white 1%, transparent) 45%,
    transparent);
--skin-specular:
  inset 0 0.5px 0 color-mix(in srgb, white 45%, transparent),
  inset 0 -0.5px 0 color-mix(in srgb, black 5%, transparent);
--skin-window-backdrop: blur(20px) saturate(1.7);
--skin-overlay-backdrop: blur(4px) saturate(170%) brightness(1.04);
```

`[data-skin="frosted"]` overrides only:
```css
--skin-window-backdrop: blur(51px) saturate(1.7);
--skin-overlay-backdrop: blur(24px) saturate(170%) brightness(1.04);
```

Application rules in `skins.css`:
- `.ws-menu, .new-menu, .toast, .tip` get `backdrop-filter: var(--skin-overlay-backdrop)` and `background-image: var(--skin-overlay-sheen)`.
- `dialog.modal, dialog.palette` get the sheen; glass/frosted add backdrop-filter, `box-shadow: var(--skin-specular), 0 4px 14px rgb(0 0 0 / 0.2)`.
- glass/frosted menus add the same specular + 0 4px 14px shadow; tooltips get `background: var(--skin-liquid-tint); border-color: var(--line-default); backdrop-filter: var(--skin-overlay-backdrop)` + specular.
- `dialog.palette::backdrop` in glass/frosted: `rgb(0 0 0 / 0.35)`.
- `.font-menu` inside glass/frosted dialogs gets `color-mix(in srgb, var(--c-overlay) 86%, transparent)` so nested glass labels stay readable.

Sibling skin materials for contrast:
- `acrylic`: `--skin-window-backdrop: blur(34px) saturate(1.1)`, `--skin-overlay-backdrop: blur(24px) saturate(1.1)`, subtle top sheen (ink 4%), grain SVG `feTurbulence` texture at 0.035, edge ink 9%.
- `aero`: vivid accent-derived HSL surfaces (`hsl(from var(--c-accent) ...)`), window/overlay `blur(18px) saturate(1.9)`, multi-layer chrome sheen + repeating streak texture, panel highlight ring/inset glow, glossy capsule window controls and primary button bevels, text halo.
- `transparent`: reduced-opacity solid surfaces (`--sidebar-bg: color-mix(canvas 62%, transparent)`), no backdrop filter, ink 8% edge.
- `solid`: everything off (`--skin-*: none/transparent`, indicator = `--fill-active`).

## Android reference (BitChord)

- Vendored `Kyant0/backdrop` v2.0.0 (Apache-2.0) under `app/src/main/java/com/music/bitchord/ui/components/backdrop/`, plus app glue adapted from EchoMusicApp/Echo-Music (GPL-3.0). Reimplement the math; check licences before copying code.
- Backdrop: `rememberLayerBackdrop(onDraw = paintBackdrop)` where `paintBackdrop = { drawRect(windowBackground); drawContent() }`, provided via `LocalAppBackdrop` / `LocalLiquidGlassEnabled`. Pages paint no own background, so the explicit window background rect is required for an opaque recording; otherwise glass blurs artwork but leaves sharp text on flat areas.
- Draw pipeline: `drawBackdrop(backdrop, shape, effects, highlight, shadow, onDrawSurface)` → colour controls saturation 1.5 → blur 8dp → lens(refractionHeight 24dp, refractionAmount 24dp (negative), depthEffect true, chromaticAberration true) → Highlight.Default → Shadow.Default → tint `#FAFAFA`/`#121212` at 40% alpha.
- Resolution scale 0.33: backdrop recorded/processed at ⅓ size, upscaled; blur/lens params pre-multiplied by 0.33. 9× fewer pixels; matters with up to six glass surfaces.
- Highlight shader: `pow(abs(dot(sdfGradient, lightDirection)), falloff)`, light 45°, falloff 1, white, `BlendMode.Plus`; also reused as `liquidGlassRim()` for small controls on flat backgrounds (no capture/blur/lens).
- Shapes restricted to `CornerBasedShape` (rounded rects); lens throws otherwise.
- Modes:
  - Normal: saturation 1.5, blur 8dp @ ⅓ res, lens 24dp/24dp with dispersion.
  - Glass performance setting: no lens; blur 16dp @ ¼ res; rim/tint/shadow unchanged.
  - Reduce dynamic blur setting: solid fill + 0.5dp white-10% hairline; backdrop recording stops.
  - Unsupported API <31: no glass; API 31–32: blur/vibrancy only, no lens.
  - Lightweight variant: tint + rim + hairline only, zero capture.
- Used on: floating bottom nav bar, glass tab bar (selection pill refracts the bar's own exported glass layer), floating top controls, detail-screen buttons (rim/lightweight variants).
- Content on glass: pure black/white by theme luminance, not theme greys.

## Browser support and fallbacks

| Browser | blur/saturate `backdrop-filter` | `backdrop-filter: url(#svg)` |
|---|---|---|
| Chrome / Edge / WebView2 (Tauri) | Yes | Yes — verify exact WebView2 build |
| Firefox | Yes | Yes |
| Safari | Yes (`-webkit-` historically) | No — falls back to plain CSS declaration |

Pattern: base CSS approximation first, inline `url()` declaration on top. Unsupported engines drop the unsupported declaration and keep the fallback. For a Windows desktop Tauri app (WebView2 = Chromium) real refraction is viable; for a public website ship CSS frost by default and treat refraction as progressive enhancement.

## Performance rules

- Small surfaces only; `backdrop-filter` reprocesses every frame content scrolls underneath. Full-window glass over scrolling content janks; Monoloth's desktop shell window backdrop (`--skin-window-backdrop` on `.app`) is the deliberate exception and still needs performance testing.
- Generate maps at CSS-pixel size, never device pixels (Monoloth uses half CSS px). Regenerate on `ResizeObserver` only (rAF-coalesced, debounced for continuous resizes).
- Never animate `scale` per frame on the refracting surface (regenerates/resamples the map). Animate opacity/transform of the surface instead.
- Keep a frost fallback (blur + saturate, no `url()`); drop dispersion first, displacement second.
- Nested backdrop roots: an element with `backdrop-filter` becomes a backdrop root; glass inside samples the already-filtered backdrop, not the page. Keep the glass layer as a sibling/`::before` behind content.
- Reuse cached map data URIs (LRU ~16); clear inline filters when inactive.

## Accessibility

- `prefers-contrast: more`: opaque tint (`#f2f2f2` / `#0e0e0e`), drop backdrop filters and sheens, deepen labels/dividers. Monoloth's media block forces `--menu-bg/--surface-overlay/--surface-bg/--skin-dialog-bg: var(--c-overlay)`, removes `--skin-window-backdrop`, `--skin-overlay-backdrop`, `--skin-specular`, `--skin-overlay-sheen`, and disables backdrop-filter on glass `.tip`/`.browser__card`.
- `prefers-reduced-transparency: reduce`: all skins revert to solid token values (`--surface-*: var(--c-*)`, sidebar/stage = canvas, overlays = `--c-overlay`, no window/overlay backdrop, no sheen/texture/panel/chrome shadows, `--skin-specular: transparent`); `dialog::backdrop` and glass `.tip`/`.browser__card` lose backdrop-filter. JS glass listens to the media query and clears inline styles.
- Content *over* glass should be pure black/white by luminance; text-heavy surfaces need an opaque/solid-fill setting.
- Testing checklist: scroll content behind surface (tracks, no tearing), resize (map regenerates, corners align), check all four corners for filter-region clipping, light/dark, `prefers-contrast: more`, forced-colours, reduced transparency, Safari fallback, packaged WebView2 build, low-power GPU jank vs frost fallback.
