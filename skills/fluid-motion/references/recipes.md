# Motion recipes

## Contents

- [Shared math](#shared-math)
- [WAAPI hero transition](#waapi-hero-transition)
- [Menu morph and menu fusion](#menu-morph-and-menu-fusion)
- [Dialog fusion](#dialog-fusion)
- [FLIP helpers](#flip-helpers)
- [Drag-lens state machine](#drag-lens-state-machine)
- [rAF loop patterns](#raf-loop-patterns)
- [Monoloth helper map](#monoloth-helper-map)

## Shared math

```ts
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const remapWindow = (p: number, start: number, duration: number) =>
  duration <= 0 ? (p >= start ? 1 : 0) : clamp01((p - start) / duration);
```

## WAAPI hero transition

A complete, adaptable implementation of the multi-part surface morph (miniplayer ↔ full screen). The BitChord production code (`shell/fullScreenTransition.ts`) is React-specific; this captures the same mechanics: 480ms shared clock, 48 sampled keyframes per part, critically-damped spring progress on open / ease-out-cubic on close, remapped progress windows per part, clip-path container morph, FLIP artwork with radius counter-scale, synchronous start pin, and total finish/cancel restoration.

```ts
interface Rect { left: number; top: number; width: number; height: number; }

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const remapWindow = (p: number, start: number, duration: number) =>
  duration <= 0 ? (p >= start ? 1 : 0) : clamp01((p - start) / duration);
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  left: lerp(a.left, b.left, t), top: lerp(a.top, b.top, t),
  width: lerp(a.width, b.width, t), height: lerp(a.height, b.height, t)
});
// Inset a viewport-space rect `r` inside the fixed container rect `box`.
function insetClip(r: Rect, box: Rect, radius: number): string {
  const top = r.top - box.top;
  const right = box.left + box.width - (r.left + r.width);
  const bottom = box.top + box.height - (r.top + r.height);
  const left = r.left - box.left;
  return `inset(${top.toFixed(2)}px ${right.toFixed(2)}px ${bottom.toFixed(2)}px ${left.toFixed(2)}px round ${radius.toFixed(2)}px)`;
}

interface HeroArtwork {
  el: HTMLElement;                    // destination artwork, already in final layout
  from: Rect; to: Rect;               // source and destination viewport rects
  inner?: HTMLElement;                // element carrying the visual border-radius
  radius?: [number, number];          // visual radius from → to
  fadeIn?: [number, number];          // open fade window (default [0, 0.18])
  fadeOut?: [number, number];         // close fade window (default [0.85, 1])
}

interface HeroWindow {
  el: HTMLElement;
  opacity?: [number, number];
  opacityWindow?: [number, number];   // progress window (default [0, 1])
  y?: [number, number];               // translateY px across window
  yWindow?: [number, number];
  scale?: [number, number];
  scaleWindow?: [number, number];
}

interface HeroOptions {
  container: HTMLElement;             // position: fixed; sized to `to`
  from: Rect; to: Rect;               // e.g. pill rect → full-screen rect
  radius: [number, number];
  artworks?: HeroArtwork[];
  windows?: HeroWindow[];
  sources?: HTMLElement[];            // hidden synchronously during the flight
  closing?: boolean;
  duration?: number;                  // default 480
  reducedMs?: number;                 // default 150
  onPin?: () => void;
  onFinish?: () => void;
}

function playHeroMorph(options: HeroOptions): { cancel(): void; finished: Promise<void> } {
  const { container, from, to, closing = false, duration = 480, reducedMs = 150 } = options;
  const artworks = options.artworks ?? [];
  const windows = options.windows ?? [];
  const sources = options.sources ?? [];
  const restore: Array<() => void> = [];
  let done = false;
  let raf = 0;
  const anims: Animation[] = [];
  let resolve = () => {};
  const finished = new Promise<void>((r) => { resolve = r; });
  const remember = (el: HTMLElement, prop: string): void => {
    const previous = el.style.getPropertyValue(prop);
    restore.push(() => {
      if (previous) el.style.setProperty(prop, previous);
      else el.style.removeProperty(prop);
    });
  };
  const finishNow = (): void => {
    if (done) return;
    done = true;
    if (raf) cancelAnimationFrame(raf);
    for (const anim of anims) anim.cancel();      // cancel BEFORE clearing styles
    anims.length = 0;
    for (const fn of restore) fn();
    options.onFinish?.();
    resolve();
  };

  // No WAAPI: finish immediately. Reduced motion: 150ms fade-in on open, immediate finish on close.
  const canAnimate = typeof container.animate === 'function';
  if (!canAnimate || reducedMotion()) {
    if (!canAnimate || closing) { finishNow(); return { cancel: finishNow, finished }; }
    remember(container, 'opacity');
    container.style.opacity = '0';
    const fade = runAnim(container, [{ opacity: '0' }, { opacity: '1' }],
      { duration: reducedMs, easing: 'ease-out', fill: 'both' });
    if (!fade) { finishNow(); return { cancel: finishNow, finished }; }
    anims.push(fade);
    fade.onfinish = finishNow;
    fade.oncancel = finishNow;
    return { cancel: finishNow, finished };
  }

  // 1. Pin the start state synchronously (no first-frame flash of the end state).
  for (const el of [
    container,
    ...artworks.map((a) => a.el),
    ...artworks.flatMap((a) => a.inner ? [a.inner] : []),
    ...windows.map((w) => w.el)
  ]) {
    remember(el, 'will-change');
  }
  remember(container, 'clip-path');
  container.style.willChange = 'clip-path';
  container.style.clipPath = insetClip(from, to, options.radius[0]);
  for (const source of sources) {
    remember(source, 'visibility');
    source.style.visibility = 'hidden';
  }
  for (const art of artworks) {
    remember(art.el, 'transform'); remember(art.el, 'opacity'); remember(art.el, 'transform-origin');
    art.el.style.transformOrigin = 'center';
    const r = art.from;
    const tx = r.left + r.width / 2 - (art.to.left + art.to.width / 2);
    const ty = r.top + r.height / 2 - (art.to.top + art.to.height / 2);
    art.el.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${r.width / art.to.width}, ${r.height / art.to.height})`;
    // Pin opacity to the same t=0 value the first keyframe will use (default open → 0, close → 1).
    const [fadeStart, fadeEnd] = closing ? (art.fadeOut ?? [0.85, 1]) : (art.fadeIn ?? [0, 0.18]);
    const startAlpha = closing
      ? 1 - remapWindow(0, fadeStart, fadeEnd - fadeStart)
      : remapWindow(0, fadeStart, fadeEnd - fadeStart);
    art.el.style.opacity = String(startAlpha);
    if (art.inner && art.radius) {
      remember(art.inner, 'border-radius');
      const minScale = Math.min(r.width / art.to.width, r.height / art.to.height) || 1;
      art.inner.style.borderRadius = `${art.radius[0] / minScale}px`;
    }
  }
  for (const w of windows) {
    remember(w.el, 'opacity'); remember(w.el, 'transform');
    const y = w.y ? w.y[0] : 0;
    w.el.style.opacity = String(w.opacity ? w.opacity[0] : 1);
    w.el.style.transform = `translate3d(0, ${y}px, 0)${w.scale ? ` scale(${w.scale[0]})` : ''}`;
  }
  options.onPin?.();

  // 2. Defer heavy keyframe construction one frame so the pinned state paints first.
  raf = requestAnimationFrame(() => {
    raf = 0;
    if (done) return;
    const steps = 48;
    const progress = (u: number) => closing ? 1 - (1 - u) ** 3 : springStep(u);
    const containerFrames: Keyframe[] = [];
    const artFrames = artworks.map(() => [] as Keyframe[]);
    const innerFrames = artworks.map(() => [] as Keyframe[]);
    const winFrames = windows.map(() => [] as Keyframe[]);
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const p = progress(u);
      const rect = lerpRect(from, to, p);
      containerFrames.push({ clipPath: insetClip(rect, to, lerp(options.radius[0], options.radius[1], p)) });
      artworks.forEach((art, index) => {
        const r = lerpRect(art.from, art.to, p);
        const tx = r.left + r.width / 2 - (art.to.left + art.to.width / 2);
        const ty = r.top + r.height / 2 - (art.to.top + art.to.height / 2);
        const sx = r.width / art.to.width;
        const sy = r.height / art.to.height;
        const [fadeStart, fadeEnd] = closing ? (art.fadeOut ?? [0.85, 1]) : (art.fadeIn ?? [0, 0.18]);
        const alpha = closing
          ? 1 - remapWindow(p, fadeStart, fadeEnd - fadeStart)
          : remapWindow(p, fadeStart, fadeEnd - fadeStart);
        artFrames[index]!.push({
          transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
          opacity: alpha.toFixed(3)
        });
        if (art.inner && art.radius) {
          // Animate the inner radius on the same clock so the VISUAL radius stays true:
          // rendered radius = cssRadius × min(sx, sy), so cssRadius = visualRadius / min(sx, sy).
          const minScale = Math.min(sx, sy) || 1;
          const visualRadius = lerp(art.radius[0], art.radius[1], p);
          innerFrames[index]!.push({ borderRadius: `${(visualRadius / minScale).toFixed(2)}px` });
        }
      });
      windows.forEach((w, index) => {
        const frames: Keyframe = {};
        if (w.opacity) {
          const [s, d = 1] = w.opacityWindow ?? [0, 1];
          frames.opacity = String(lerp(w.opacity[0], w.opacity[1], remapWindow(p, s, d - s)));
        }
        const parts: string[] = [];
        if (w.y) {
          const [s, d = 1] = w.yWindow ?? [0, 1];
          parts.push(`translate3d(0, ${lerp(w.y[0], w.y[1], remapWindow(p, s, d - s)).toFixed(2)}px, 0)`);
        }
        if (w.scale) {
          const [s, d = 1] = w.scaleWindow ?? [0, 1];
          parts.push(`scale(${lerp(w.scale[0], w.scale[1], remapWindow(p, s, d - s)).toFixed(4)})`);
        }
        if (parts.length) frames.transform = parts.join(' ');
        winFrames[index]!.push(frames);
      });
    }
    const opts: KeyframeAnimationOptions = { duration, easing: 'linear', fill: 'both' };
    const main = runAnim(container, containerFrames, opts);
    if (!main) { finishNow(); return; }
    anims.push(main);
    artworks.forEach((art, index) => {
      art.el.style.willChange = 'transform, opacity';
      const a = runAnim(art.el, artFrames[index]!, opts);
      if (a) anims.push(a);
      if (art.inner && art.radius) {
        art.inner.style.willChange = 'border-radius';
        const radiusAnim = runAnim(art.inner, innerFrames[index]!, opts);
        if (radiusAnim) anims.push(radiusAnim);
      }
    });
    windows.forEach((w, index) => {
      w.el.style.willChange = 'transform, opacity';
      const a = runAnim(w.el, winFrames[index]!, opts);
      if (a) anims.push(a);
    });
    main.onfinish = finishNow;
    main.oncancel = finishNow;
  });
  return { cancel: finishNow, finished };
}
```

Usage sketch:

```ts
const from = pill.getBoundingClientRect();        // measured before mutating
const to = full.getBoundingClientRect();
const flight = playHeroMorph({
  container: full, from, to, radius: [from.height / 2, 26],
  sources: [pillArtwork],
  artworks: [{ el: fullArtwork, from: pillArt.getBoundingClientRect(), to: fullArt.getBoundingClientRect(), inner: fullArtInner, radius: [6, 10] }],
  // Optional timed chrome; these are BitChord's tuned windows:
  windows: [
    { el: backdrop, opacity: [0, 1], opacityWindow: [0, 0.35] },
    { el: chrome, opacity: [0, 1], opacityWindow: [0.16, 0.78], y: [14, 0], yWindow: [0.12, 0.84] }
  ]
});
// cancel mid-flight: flight.cancel(); await flight.finished;
```

Close uses the same call with `closing: true`, reversed `from`/`to` semantics (pass the current full rect as `from` and pill rect as `to`; default art fade-out window is `[0.85, 1]`), plus close-window examples from the design doc: sheet opacity 1→0 over `p 0.7–1.0`, pill opacity 0→1 over `p 0.8–1.0` (`{ opacity:[1,0], opacityWindow:[0.7,1] }` and `{ opacity:[0,1], opacityWindow:[0.8,1] }`).

Rules:
- Measure before mutating. Hide real source artwork/trigger during flight; restore on finish/cancel.
- Promote only changing props via `will-change`; restore previous values on finish/cancel.
- On finish/cancel: `anim.cancel()` every part **first**, then restore/clear inline styles. `finishNow` is idempotent so finish + cancel can't double-fire.
- Reduced motion: 150ms opacity fade, no flight, no hidden sources.
- If the parts only toggle between two states with no measured rect flight, prefer a declarative phase attribute (`data-fs-phase="entering|open|closing"`) with CSS transitions (staggered `--spring-soft` on open, fast `ease-in` on close) over WAAPI. This pattern is also why Monoloth's dialogs/menus mostly use CSS transitions + pinned morphs rather than a full WAAPI hero.

## Menu morph and menu fusion

### CSS-transition fusion (anchor is an element)

`createMenuFusion` in `context-menu.ts`:

1. Measure settled `menu` and inner `content`; read end radius (default 12) and trigger radius.
2. `startRadius = min(min(anchor.width, anchor.height) / 2, triggerRadius || 10)`.
3. Hide trigger (`opacity: 0`, `transition: none`, remember previous values).
4. Pin menu: `transition: none`, `width/height = anchor size`, `minWidth: 0`, `borderRadius: startRadius`, `transform: translate3d(anchor.left - menuLeft, anchor.top - menuTop, 0)`, `transformOrigin: top left`, `overflow: hidden`, `willChange: width, height, border-radius, transform`.
5. Pin content: `width: contentWidth`, `transformOrigin: <anchor centre relative to content>`, `opacity: 0`, `transform: scale(0.86)`, `transition: none`.
6. Force reflow (`void menu.offsetHeight`).
7. Next rAF:
   - `menu.style.transition = 'width 0.5s var(--spring-hero), height 0.5s var(--spring-hero), border-radius 0.34s ease-out, transform 0.5s var(--spring-hero)'`
   - target natural `width`, `height`, `endRadius`, `transform: translate3d(0, 0, 0)`
   - `content.style.transition = 'opacity 0.22s ease-out 0.06s, transform 0.46s var(--spring-soft) 0.03s'`
   - content to `opacity: 1; transform: scale(1)`
   - settle timer 520ms: `transition: none`, clear width/height/minWidth/borderRadius/transform/willChange/transition; reflow; clear content inline width/transition/opacity/transform/transformOrigin; call `onSettle` (apply liquid glass after settle so the backdrop isn't filtered during resize).
8. Close: capture current rect/radius; pin current px values; `overflow: hidden`; content exits `opacity 0.1s ease-in, transform 0.22s ease-in` to scale 0.86; force reflow; menu transitions to anchor rect with `width/height 0.3s var(--spring-close), border-radius 0.26s ease-out, transform 0.3s var(--spring-close), opacity 0.1s ease-out 0.2s`; reveal trigger at 190ms; done/remove at 310ms.
9. `cleanup()` sets `closing = true`, cancels rAF and all timers, restores trigger. Close is idempotent. Reduced motion / legacy skips fusion entirely.

### WAAPI clip-path morph (anchor is a point/rect)

`startMenuMorph(menu, menuLeft, menuTop, anchor)`:

```ts
const anchorRadius = Math.min(radius, Math.min(anchor.width, anchor.height) / 2);
const fromTop = clamp(anchor.top - menuTop, 0, height);
const fromLeft = clamp(anchor.left - menuLeft, 0, width);
const fromBottom = clamp(height - (anchor.top + anchor.height - menuTop), 0, height);
const fromRight = clamp(width - (anchor.left + anchor.width - menuLeft), 0, width);
const steps = 48;
const keyframes: Keyframe[] = [];
for (let i = 0; i <= steps; i++) {
  const p = springStep(i / steps);
  keyframes.push({
    clipPath: `inset(${lerp(fromTop, 0, p).toFixed(1)}px ${lerp(fromRight, 0, p).toFixed(1)}px ${lerp(fromBottom, 0, p).toFixed(1)}px ${lerp(fromLeft, 0, p).toFixed(1)}px round ${lerp(anchorRadius, radius, p).toFixed(1)}px)`,
    opacity: String(remapWindow(p, 0, 0.25))
  });
}
const main = runAnim(menu, keyframes, { duration: 500, easing: 'linear' });
if (!main) return null;
const anims: Animation[] = [main];
// Stagger groups 220ms, 30ms * index, spring-soft, translateY(4px) -> none, fill backwards.
const sections = [...menu.querySelectorAll<HTMLElement>('.ws-menu__group')];
sections.forEach((section, index) => {
  const anim = runAnim(section,
    [{ opacity: '0', transform: 'translateY(4px)' }, { opacity: '1', transform: 'none' }],
    { duration: 220, delay: index * 30, easing: readEasing('--spring-soft', 'cubic-bezier(0.22, 1, 0.36, 1)'), fill: 'backwards' });
  if (anim) anims.push(anim);
});
main.onfinish = () => { for (const a of anims) a.cancel(); };
return anims;
```

## Dialog fusion

`overlay-fusion.ts` (`openDialogFusion` / `closeDialogFusion`) for native `<dialog class="modal">` / `<dialog class="palette">` with `.modal__frame` / `.palette__frame`:

- Guard: `motionMode() === 'fluid' && !reducedMotion()`, anchor connected with non-zero rect, target rect non-zero.
- Open: capture anchor + target rects; start radius = `min(min(anchor.w, anchor.h) / 2, triggerRadius || 13)`, end radius from computed `borderTopLeftRadius` (fallback 26).
- Add `is-fusing`; disable dialog transition/transform/opacity; pin dialog at target `left/top/width/height`, `margin: 0`, `right/bottom: auto`.
- Frame origin = anchor centre relative to frame box; pin frame width/height.
- Animations (`runAnim`, all `fill: 'both'`):
  - dialog `width/height/transform` from anchor size + offset to target size + identity: 500ms `--spring-hero` (fallback `cubic-bezier(0.34, 1.56, 0.64, 1)`),
  - dialog `borderRadius` start→end: 340ms `ease-out`,
  - dialog opacity 0→1: 200ms `ease-out`,
  - frame `opacity 0, scale(0.94)` → `opacity 1, scale(1)`, origin at anchor centre: 460ms, delay 30ms, `--spring-soft` (fallback `cubic-bezier(0.22, 1, 0.36, 1)`).
- After 520ms (if not closing): cancel all animations first, clear frame/dialog inline styles, remove `is-fusing`, call `onSettle`.
- Close: bail if no state/closing/reduced; capture current rect/radius; pin; cancel prior animations; compute frame origin; reflow.
  - dialog size/transform to anchor: 300ms `--spring-close` (fallback `cubic-bezier(0.32, 0.72, 0, 1)`),
  - radius current→start: 260ms `ease-out`,
  - opacity keyframes `[{opacity:1, offset:0}, {opacity:1, offset:0.6}, {opacity:0, offset:1}]`: 300ms `ease-in`,
  - frame `scale(1)`→`scale(0.94)` + opacity→0: 240ms `ease-in`.
- After 310ms: cancel animations, clear frame/dialog styles (keep opacity), set `opacity: 0`, remove `is-fusing is-fusing-closing`, call `done()`.
- `cleanupDialogFusion(dialog)` is attached to the dialog `close` event and cancels timers/animations, clears inline styles, removes classes.
- CSS: `dialog.modal.is-fusing, dialog.palette.is-fusing { transition: none !important; }`. Backdrop fades in via `dialog[open]::backdrop` opacity + blur transition; `.is-fusing-closing::backdrop` fades blur to 0.

## FLIP helpers

```ts
export function revealElement(el: HTMLElement, options: RevealOptions = {}): Animation | null {
  if (reducedMotion() || typeof el.animate !== 'function') return null;
  revealAnims.get(el)?.cancel();
  const fluid = motionMode() === 'fluid';
  const x = options.x ?? 0, y = options.y ?? 4, scale = options.scale ?? 1;
  const from = `translate3d(${x}px, ${y}px, 0)${scale === 1 ? '' : ` scale(${scale})`}`;
  const duration = options.duration ?? (fluid ? 320 : 150);
  const easing = fluid
    ? readEasing(options.easing === 'out' ? '--ease-out-panel' : '--spring-soft',
        options.easing === 'out' ? 'cubic-bezier(0.215, 0.61, 0.355, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)')
    : readEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)');
  const anim = runAnim(el, [{ opacity: '0', transform: from }, { opacity: '1', transform: 'none' }],
    { duration, delay: options.delay ?? 0, easing, fill: 'backwards' });
  // track in WeakMap<HTMLElement, Animation>, cancel previous; clear on finish/cancel
  return anim;
}
```

`placePillFluid` (indicator/pill):
- Bail (`false`, legacy placement) when instant (cancel flight + clear inline), width ≤ 0, not fluid, reduced motion, no current width, no offsetParent, prev width ≤ 0.
- Measure parent + previous visual rect; cancel pending cleanup timer.
- `transition: none`; set `left`, `width` to target layout values.
- If within 1px of target: cancel flight and return true.
- `transformOrigin: left center`; `transform: translate3d(prevLeft - left, 0, 0) scaleX(prevWidth / width)`; `willChange: transform`; force reflow; `transition: transform .42s var(--spring-hero)`; transform home.
- Cleanup at 460ms restores `transition`, `transform`, `willChange`, `transformOrigin`.
- Monoloth's internal `cancelPillFlight` (not exported) clears the WeakMap timer and inline transition/transform/will-change/origin; `cancelReveal` clears the WeakMap-tracked reveal animation.

`settleGhost(ghost, target)`:
- Remove `is-picked`; measure from; reset transform; fix at `from.left/top`.
- dx/dy = target delta, or `(0, 10)` when no target.
- WAAPI opacity 1→0 + `translate3d(dx, dy, 0) scale(0.96)`, 240ms target / 160ms no target, easing `--spring-soft`.
- Remove on finish/cancel; remove immediately when reduced/legacy/no animate.

Ghost pickup CSS: `[data-motion="fluid"] .tab-ghost.is-picked { scale: 1.03; animation: ghost-pickup .34s var(--spring-hero) backwards; }` with `from { scale: .95 } to { scale: 1.03 }`.

## Drag-lens state machine

Applies to switch, slider, segmented control, settings nav, choice cards. Per-component classes/geometry live in the `fluid-components` skill; the shared lens geometry and look are below.

Lens geometry and look (Monoloth values):
- Segmented/nav/card indicators expand around the active item rect: `left − 6px`, `top − 2px`, `width + 12px`, `height + 4px` (`seg` pill uses `top: -2px; bottom: -2px` with left/width expansion).
- Switch thumb rest 38×24 on a 62×28 track, expands to a 50×34 lens centered over the resting pill position (`thumbLeft = restLeft − (thumbW − restW)/2`, `thumbTop = (trackH − thumbH)/2`).
- Slider handle rest 38×24, expands to a 50×34 lens centered with `translate3d((restW − lensW)/2, 0, 0)`.
- Expanded lens styling: transparent fill; `backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06)` (+ `-webkit-` twin); shadows below. Switch-on thumbs and slider handles add accent inner glows (`inset 0 2px 3px accent/50%`, `inset 0 -2px 3px accent/55%`, `inset -2px 0 3px accent/45%`); choice-card indicator lenses keep only the base glass shadow.

```css
/* clear glass lens (holding / dragging / pulsing) */
.lens {
  background: transparent;
  -webkit-backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06);
  backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06);
  box-shadow:
    0 4px 14px rgb(0 0 0 / 0.26),
    0 0 0 0.75px rgb(255 255 255 / 0.16),
    inset 0 1px 1px rgb(255 255 255 / 0.22),
    inset 0 -1px 2px rgb(0 0 0 / 0.22);
}
/* card-indicator lens replaces the accent border/ring with the same glass shadow */
.card-indicator.is-glass {
  border-color: transparent;
  background: transparent;
  -webkit-backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06);
  backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06);
  box-shadow:
    0 4px 14px rgb(0 0 0 / 0.26),
    0 0 0 0.75px rgb(255 255 255 / 0.16),
    inset 0 1px 1px rgb(255 255 255 / 0.22),
    inset 0 -1px 2px rgb(0 0 0 / 0.22);
}
```

Generic lifecycle:
```
idle → pointerdown (primary, enabled, fluid && !reduced) → holding (lens expands)
holding → move < 3px → release: click path (no drag commit)
holding → move ≥ 3px → dragging (capture pointer, preventDefault, live geometry 1:1)
dragging → pointerup → commit if changed; pulse 300ms (lens stays open); suppress trailing click
dragging → pointercancel / lostpointercapture / blur → reset, no commit
```

Rules:
- Store per-element pulse timers in a `WeakMap<HTMLElement, number>`; cancel prior timer before re-pulsing.
- Apply lens geometry during hold using the *active* item rect (expanded by 6px horizontally / 2px vertically in Monoloth), not the pointer rect.
- Segmented/nav indicator interpolation (`segPillRect`): clamp to first/last rect outside the span; between adjacent centres interpolate `left` and `width` (or `top`/`height` vertically) linearly.
- Card selector: nearest 2D centre (`nearestCardIndex` using squared distance).
- Switch drag ratio: `clamp01(startRatio + dx / travel)` with `travel = 20`; commits at `ratio >= 0.5`; `visualOn` flips at ≥ 0.5 during drag.
- Slider: native range input stays interactive (`input` event calls `syncSlider` which sets `--slider-ratio` on `.slider`); hold adds `is-holding` (lens), drag adds `is-dragging` (removes fill transition, quickens shape transitions).
- Swallow the post-drag click via capture-phase document click handler + `preventDefault/stopPropagation`; guard with `event.isTrusted` where programmatic `target.click()` is used to commit. Also guard the checkbox `change` handler with a suppression flag.
- Reset drag state on `pointercancel`, `lostpointercapture`, and window `blur`; controls with layout animation set `syncIndicator` after state updates, with `instant` only on initial render.

## rAF loop patterns

```ts
// Delta-time accumulation with throttled paint (BitChord's now-playing bars)
let elapsed = 0, last = performance.now(), lastPaint = 0;
function tick(now: number) {
  elapsed += now - last; last = now;
  if (now - lastPaint >= 25) {
    lastPaint = now;
    bars.forEach((bar, i) => {
      const h = playingBarHeight(i, min, elapsed); // pure function; per-bar periods 520/650/780ms
      bar.style.transform = `scaleY(${h})`;
    });
  }
  if (playing && !reduced && visible) raf = requestAnimationFrame(tick);
}
```

```ts
// Visibility gated: stop scheduling while hidden, resume on visibilitychange
let raf = 0;
function frame(now: number) {
  if (document.hidden) { raf = 0; return; }
  render(now);
  raf = requestAnimationFrame(frame);
}
function start() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start();
});
```

```ts
// Timer-stepped audio fade (must progress while hidden)
let timer: ReturnType<typeof setTimeout> | null = null;
function step() {
  const position = audio.currentTime; // clock-derived; late ticks land further along
  applyGain(position);
  if (position < fadeEnd) timer = setTimeout(step, 40); // self-rescheduling: one pending tick max
  else timer = null;
}
timer = setTimeout(step, 40);
// teardown: if (timer) clearTimeout(timer); timer = null;
```

Throttle re-entry: paint at most every 25ms; don't run a loop "just in case"; start loops on interaction and stop on release; cancel rAF/timers in teardown.

## Monoloth helper map

| Export | File | Purpose |
|---|---|---|
| `springStep(u)` | `motion.ts` | Critically-damped normalize step response |
| `motionMode()` / `reducedMotion()` | `motion.ts` | Fluid/legacy gate and reduced-motion query |
| `readEasing(varName, fallback)` | `motion.ts` | Cached computed CSS easing token lookup |
| `runAnim(el, keyframes, options, fallback)` | `motion.ts` | `el.animate` with cubic-bezier fallback |
| `revealElement(el, opts)` / `cancelReveal(el)` | `motion.ts` | WeakMap-tracked entrance animation |
| `settleGhost(ghost, target)` | `motion.ts` | FLIP ghost fade/settle and removal |
| `placePillFluid(pill, left, width, instant)` | `motion.ts` | FLIP indicator placement; false → legacy |
| `dragRatio`, `sliderRatio`, `syncSlider` | `motion.ts` | Ratio math + CSS var sync |
| `installSwitchDrag/installSliderDrag/installSegDrag/installNavDrag/installCardDrag` | `motion.ts` | Global delegated drag-lens installers (idempotent booleans) |
| `segPillRect`, `nearestSegIndex`, `nearestCardIndex` | `motion.ts` | Interpolated lens rect + nearest target |
| `syncSegIndicator/syncNavIndicator/syncCardIndicator(s)` | `seg.ts` | Inject/sync indicator elements, `is-instant` initial placement |
| `startMenuMorph`, `createMenuFusion` | `context-menu.ts` | WAAPI clip-path morph and CSS-transition anchor fusion |
| `openDialogFusion`, `closeDialogFusion`, `cleanupDialogFusion` | `overlay-fusion.ts` | `<dialog>` fusion with trigger |
