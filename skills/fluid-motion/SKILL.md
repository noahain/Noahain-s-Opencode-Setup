---
name: fluid-motion
description: Use when adding, tuning, or debugging UI motion in a web, desktop, or Tauri app built with the fluid system (Monoloth/BitChord tokens and springs) — spring curves and motion tokens, CSS transitions and keyframes, WAAPI morphs and hero transitions, FLIP indicators, drag-lens controls, rAF loops, reduced-motion handling, animation cleanup and performance. Not for general JS animation libraries (Framer Motion/GSAP/Lottie), game animation outside the fluid system, or CSS fluid layout/typography (clamp(), grid).
---

# Fluid Motion

Smooth UI motion is a small set of rules applied everywhere, not a library. The stack is: a token layer (durations + sampled springs) → CSS transitions for micro-interactions → `from`-only keyframes for entrances → WAAPI with sampled keyframes for hero/morph transitions → short, disciplined rAF loops. Every layer shares the same physics and cleanup discipline.

The reference implementation is Monoloth's vanilla TypeScript + CSS engine (`frontend/src/motion.ts`, `overlay-fusion.ts`, `context-menu.ts`, `seg.ts`, fluid blocks in `components.css` / `shell.css`, tokens in `tokens.css`). The source design docs also describe BitChord's React build; the rules below are framework-agnostic and notes call out where the two differ.

## The rules (why it feels smooth)

1. **Animate compositor properties.** `transform` (always `translate3d(...)` / `scale(...)`), `opacity`, sparingly `filter`/`clip-path`. Never animate `width`/`height`/`top`/`left` in loops. The one exception is short, clipped container morphs with pinned pixel sizes and a fixed cleanup timeout (menus, dialogs, liquid lens expansions).
2. **Tokens first.** Durations and curves come from CSS custom properties. Components never invent beziers. The everyday default is `0.15s ease` / `var(--dur) var(--ease)`.
3. **Springs for physical things, easings for signals.** Thumbs, pills, lens indicators, sheets, and artwork use sampled spring curves with slight overshoot. Opacity/colour/shadow fades use `ease-out` / `ease-in` — overshoot is invisible (clamped) on opacity.
4. **Asymmetric open/close.** Entrances are slower and springy; exits are faster and commit immediately (`ease-in`, `--spring-close`). A close should feel like the open playing in reverse, not a mirrored slow fade.
5. **Short micro, long hero.** Hover/press/colour: 100–250ms. Panels/drawers: ~300ms. Hero surface morphs: 420–640ms.
6. **Stagger small.** 30–100ms between siblings, with `backwards` fill so delayed elements hold their start state instead of flashing visible.
7. **Pin, then animate.** Set the start state synchronously (or in the first frame) before building the animation. Force a reflow (`void el.offsetHeight`) between setting `transition: none` + start state and setting the transition + target state. Never allow a one-frame flash of the end state.
8. **Loops write styles directly, not state.** rAF loops mutate `el.style`/refs; no framework re-render per frame. Throttle paints when 60fps is unnecessary (25ms in BitChord's now-playing bar meter). Pause when hidden, offscreen, paused, or reduced-motion.
9. **Reduced motion is a kill switch, not a suggestion.** One global CSS block collapses all durations; JS guards anything CSS can't reach (WAAPI, drag lenses, loops, morphs) with `matchMedia('(prefers-reduced-motion: reduce)')`.
10. **Motion is opt-in-able and gated.** Monoloth keeps a legacy motion baseline in `:root` tokens and layers fluid springs under `[data-motion="fluid"]`; fluid-only JS checks `motionMode() === 'fluid'`. Gate new fluid behavior the same way so the fallback stays coherent.
11. **Cleanup is total.** Every timer, rAF, ResizeObserver, and Animation has a cancel path. On WAAPI finish: `cancel()` every animation before clearing inline styles; clearing styles while `fill: 'forwards'` holds are alive leaves stale values. Restore `will-change` and any saved inline styles.
12. **Drags track the pointer 1:1.** While dragging, a transitioning `transform`/position lags behind the cursor. Drop the transform transition during drag, spring back on release, and suppress the synthetic click that follows a real drag.

## Pick the technique

| What you're animating | Technique | Key details |
|---|---|---|
| Hover, press, colour, shadow, toggle thumb | CSS transition | Composited props; press feedback is a quick `scale(0.95–0.97)` released on a spring |
| Element entering a page/section | `from`-only `@keyframes` or WAAPI reveal | Natural style is the implicit `to`; `backwards` fill; stagger 30–100ms |
| Icon state morph | Stacked layers / multi-phase keyframes | States share one grid cell; enter/exit layers instead of swapping glyphs |
| Pill/indicator moving between buttons | FLIP (`placePillFluid` / indicator sync) | Snap layout rect, invert with `translate3d` + `scaleX`, force reflow, spring transform home |
| Menu, tooltip, dialog growing from a trigger | Pinned container morph / WAAPI clip-path morph | Pin at anchor rect/radius, hide trigger, animate to natural size with `--spring-hero` |
| Multi-part hero transition (e.g. miniplayer ↔ fullscreen) | WAAPI sampled keyframes | One clock, remapped progress windows, 48 keyframe steps, `easing: 'linear'` |
| Thumb/slider/segmented/nav/card drag | Pointer-capture drag lens | 3px deadzone, ratio/travel math, 300ms settle pulse, click suppression |
| Continuous meters, bars, cursor, shader | rAF loop | Write directly to styles; delta-time accumulation; stop when hidden |
| Must progress while hidden (audio fade) | Timer-stepped + clock-derived | `setTimeout` ~40ms; Chrome stops rAF in background/covered windows |

## Token layer

Fluid spring tokens are sampled second-order step responses stored as CSS `linear()` easings:

| Token | Character | Used for | Typical duration |
|---|---|---|---|
| `--spring-hero` | Largest overshoot (~1.02) | Switch thumbs, pills, indicators, menu open, dialog fusion | 0.42–0.58s |
| `--spring-soft` | Gentle overshoot (~1.008) | Content/chrome settling, reveals, groups, drawers | 0.46–0.64s |
| `--spring-close` | Fast rise, minimal overshoot | Menu/dialog/tooltip/toast exits, hover-out | 0.24–0.30s |
| `--spring-envelope` | Monotonic, no bounce | Anything opacity-adjacent where bounce could show (optional; not shipped in Monoloth's current tokens.css) | — |
| `--ease-out-panel` | Cubic ease-out `cubic-bezier(0.215, 0.61, 0.355, 1)` | Panels, drawers, stroke draws, legacy remap target | 0.3s (var `--duration-panel`) |

Monoloth's semantic motion tokens (legacy values in `tokens.css`): `--dur-fast 100ms`, `--dur 150ms`, `--dur-popover 120ms`, `--dur-slow 250ms`, `--dur-layout 180ms`, `--dur-structural 160ms`, `--dur-overlay 160ms`, `--dur-exit 100ms`, `--delay-tooltip 700ms`, `--delay-submenu 120ms`, `--dur-caret 1.1s`, `--ease cubic-bezier(0.4,0,0.2,1)`, `--ease-out cubic-bezier(0.23,1,0.32,1)`, `--ease-in-out cubic-bezier(0.77,0,0.175,1)`, `--ease-spring cubic-bezier(0.34,1.56,0.64,1)`, `--lift-popover -4px`.

Fluid mode remaps only the semantic aliases, leaving legacy untouched:

```css
@supports (transition-timing-function: linear(0, 1)) {
  [data-motion="fluid"] {
    --ease-spring: var(--spring-hero);
    --ease-in-out: var(--spring-soft);
    --ease-out: var(--ease-out-panel);
    --dur-overlay: var(--duration-panel);
    --dur-exit: 180ms;
  }
}
```

CSS transitions cannot retry with a fallback the way `runAnim` can: if an engine doesn't understand `linear(0, 1)` it drops the whole declaration, so keep the fluid remap inside the `@supports (transition-timing-function: linear(0, 1))` gate (Monoloth's shipped `tokens.css` currently remaps without the gate — add it when supporting older engines). Legacy `:root` tokens stay on cubic-beziers, so gated-off engines fall back to legacy motion. WAAPI fallbacks are handled in JS below.

Exact spring `linear()` strings, the generator for new spring curves, and the critically-damped JS spring used by WAAPI are in `references/tokens-and-springs.md`.

## Recipes (short form)

### CSS micro-interaction

```css
[data-motion="fluid"] .seg__indicator {
  transition: left 0.42s var(--spring-hero), width 0.42s var(--spring-hero),
              top 0.34s var(--spring-hero), bottom 0.34s var(--spring-hero);
}
[data-motion="fluid"] .seg.is-dragging .seg__indicator {
  transition: top 0.22s var(--spring-hero), bottom 0.22s var(--spring-hero); /* no horizontal lag while pointer drives it */
}
```

### `from`-only entrance keyframes

```css
@keyframes column-in {
  from { opacity: 0; transform: translate3d(28px, 0, 0) scale(0.98); }
}
.column { animation: column-in 0.56s var(--spring-soft) 0.06s backwards; }
```

The element's natural style is the implicit `to`, so removing the class is a clean undo.

### WAAPI hero transition (one clock, many windows)

1. Measure source and target rects before mutating.
2. Pin the start state synchronously (clip-path, hide source artwork).
3. Defer keyframe construction one rAF so first paint lands.
4. Set `will-change` only for changing properties; restore on finish/cancel.
5. Sample the progress curve into ~48 keyframes per part, run every part with `easing: 'linear'` on the same duration.
6. Give each sub-animation a remapped window of the shared progress `p`: `clamp01((p - start) / duration)`.
7. Use `clip-path: inset(... round radius)` for the container morph; FLIP the flying element from the interpolated rect with centre-based translate and `scale(sx, sy)`; divide `border-radius` by `min(sx, sy)` on an inner element so the visual radius stays true.
8. Finish: cancel all animations first, then clear inline styles. Provide a mid-flight cancel that restores the same state.
9. Reduced motion: skip the flight; on open play a 150ms fade-in (closing finishes immediately).

Open progress uses a critically-damped spring; close uses ease-out cubic `1 - (1 - u)^3` so the sheet reacts immediately instead of lingering. A complete, adaptable `playHeroMorph` implementation (sampled container clip-path, per-part windows, FLIP artwork with radius counter-scale, finish/cancel restoration, reduced-motion fade) is in `references/recipes.md`.

### Easing fallback for WAAPI

Older engines throw on `linear()` easings in `element.animate()`. Read the token once, cache it, and retry with a cubic-bezier fallback:

```ts
let easeCache = new Map<string, string>();
export function readEasing(name: string, fallback: string): string {
  const hit = easeCache.get(name);
  if (hit !== undefined) return hit;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  easeCache.set(name, value);
  return value;
}
// If themes/extensions/third motion modes can change easing tokens at runtime,
// clear or re-key easeCache on that change (Monoloth caches forever because its
// motion modes only swap between two static token sets).
export function runAnim(el: HTMLElement, keyframes: Keyframe[],
  options: KeyframeAnimationOptions, fallbackEasing = 'cubic-bezier(0.22, 1, 0.36, 1)'): Animation | null {
  if (typeof el.animate !== 'function') return null;
  try { return el.animate(keyframes, options); }
  catch { return el.animate(keyframes, { ...options, easing: fallbackEasing }); }
}
```

Fallbacks: hero `cubic-bezier(0.22, 1, 0.36, 1)`, close `cubic-bezier(0.32, 0.72, 0, 1)`; dialog fusion's hero fallback uses `cubic-bezier(0.34, 1.56, 0.64, 1)`.

### Menu / dialog morph (pinned container)

**Menu from trigger (CSS transitions):** pin the panel at the anchor's rect and radius with `transition: none`, `overflow: hidden`, fixed content width; hide the trigger. On the next rAF animate to natural px width/height/radius with `width/height/transform 0.5s var(--spring-hero)`, `border-radius 0.34s ease-out`; content fades/scales from `scale(0.86)` with `opacity 0.22s ease-out 0.06s, transform 0.46s var(--spring-soft) 0.03s`. After settling (~520ms), clear pinned dimensions and `will-change` so submenus/content can resize naturally. Close reverses with `0.3s var(--spring-close)`, content collapses first (`0.1s ease-in`, scale 0.86), opacity delayed (`0.1s ease-out 0.2s`), reveal trigger at 190ms, unmount at 310ms. Reduced motion renders immediately.

**Menu from an arbitrary point (WAAPI):** build 48 keyframes for `clip-path: inset(top right bottom left round radius)` from the anchor's clamped inset + min(radius, half anchor side) to full rect + panel radius using the critically-damped `springStep`, 500ms `linear`; opacity fades in over the first 25% of progress; stagger groups 220ms `--spring-soft` with 30ms delay and 4px rise.

**Dialog/palette fusion (WAAPI):** open runs dialog `width/height/transform` 500ms `--spring-hero`, border-radius 340ms `ease-out`, opacity 200ms `ease-out`; inner frame scales 0.94→1 over 460ms `--spring-soft` delayed 30ms from the trigger's centre (`transform-origin`). Close runs 300ms `--spring-close`, radius 260ms `ease-out`, opacity holds 1 until 60% then fades (`ease-in`), frame 240ms `ease-in` to scale 0.94; done callback at 310ms. Full code in `references/recipes.md`.

### FLIP pill and ghost settle

`placePillFluid(pill, left, width, instant)`:
1. Read previous visual rect; set `transition: none` and snap the layout rect (`left`, `width`) to the target.
2. Invert with `transform-origin: left center; transform: translate3d(prevLeft - left, 0, 0) scaleX(prevWidth / width)`.
3. Force reflow, then `transition: transform .42s var(--spring-hero)` and reset transform to identity.
4. Clear inline transition/transform/will-change after 460ms (track the timer per element in a `WeakMap` and cancel on interruption).

`settleGhost(ghost, target)`: fixed-position pickup ghost animates `translate3d(dx, dy, 0) scale(0.96)` + opacity 1→0 over 240ms `--spring-soft` (160ms drop to y+10 when no target), then removes itself on finish/cancel.

### Drag-lens controls (switch, slider, segmented, nav, cards)

Shared state machine:
1. `pointerdown` (primary button, enabled, fluid + not reduced-motion): set `is-holding`, expose expanded lens geometry. Pointer-capture timing varies by control: switch captures on pointerdown; slider tracks via document-level state without capture; segmented/nav/cards capture the container only once movement crosses the 3px drag threshold (so plain clicks still hit buttons).
2. Under 3px movement is a click, not a drag. Past 3px add `is-dragging`, compute ratio = `clamp01(startRatio + dx / travel)` (or interpolate horizontally/vertically between item centres, or nearest 2D centre for cards).
3. While dragging, drag-driven geometry updates 1:1 (no transition on that property); size/shape changes can still ease at ~0.22s.
4. On release: commit only if the value actually changed, then keep the glass lens open ~300ms (`is-pulsing`) so the settle reads as tactile, then snap back to rest geometry.
5. A real drag swallows the following click (`preventDefault` + stopPropagation, and/or a flag consumed by the input's change handler) so the control doesn't toggle twice.
6. `pointercancel`, `lostpointercapture`, and window `blur` reset state without committing. Clean timers per element in a `WeakMap`.
7. Refresh after re-render/state change; initial placement uses an `.is-instant` class (transition: none) removed on the next rAF after a forced reflow.

Lens geometry in the Monoloth reference: an indicator/thumb expands by `left − 6px`, `width + 12px`, `top − 2px`, `height + 4px` (segmented pill: top/bottom −2px) around the active item, or to fixed lens sizes for switches/sliders (50×34 overhanging a 38×24 resting pill on a 62×28 track). For **switches, sliders, and choice-card indicators** the expanded lens turns clear glass: transparent fill, `backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06)`, `0 0 0 0.75px rgb(255 255 255 / .16–.20)` rim, `inset 0 1px 1px rgb(255 255 255 / .22–.28)`, `inset 0 -1px 2px rgb(0 0 0 / .22)` bottom shade. Switch-on thumbs and slider handles additionally get accent inner glows (`inset 0 2px 3px accent/50%`, `inset 0 -2px 3px accent/55%`, `inset -2px 0 3px accent/45%`); choice-card indicator lenses keep the base glass shadow only. **Segmented and settings-nav indicators** also stretch/expand while held or dragged, but keep their surface fill (`--skin-seg-indicator`/`--fill-active`) with no backdrop blur — don't apply the glass lens styles there. The full declaration block is in `references/recipes.md`; per-component classes/geometry live in the `fluid-components` skill.

### rAF loops

Pick by what the loop drives:
- **Delta-time accumulation, throttled paint:** accumulate real deltas; paint at most every ~25ms; each bar is a pure function of elapsed time with per-bar periods so they drift out of phase.
- **Clock-stamped sync:** read the external clock and the animation timestamp in the same tick; let the clock steer; treats seeks as discontinuities, not drift to smooth away.
- **Visibility-gated render loop:** check `document.hidden` each tick and stop scheduling when hidden/offscreen.
- **Timer-stepped:** only for non-visual work that must progress while hidden (audio crossfade), driven by a 40ms `setTimeout` and clock-derived values so throttling lands further along instead of stalling.
- **Interaction-scoped:** start on gesture, stop on release (scrubber draw loop).

## Reduced motion

CSS kill switch (CSS handles transitions/animations; it cannot stop WAAPI or JS loops):

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after, dialog::backdrop {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

JS guards: `motionMode()` returns `'legacy'` only when `documentElement.dataset.motion === 'legacy'`, else `'fluid'`. `reducedMotion()` checks `matchMedia('(prefers-reduced-motion: reduce)').matches`. Guard morphs, fusion, drag lenses, reveals, ghost settles, and loops. When reduced: menu morph renders directly; hero transitions fade in over 150ms on open and finish immediately on close; drag lenses don't activate; skeletons/loaders freeze.

## Performance & cleanup checklist

- [ ] Only `transform`/`opacity` (and short clipped exceptions) animate; `translate3d` everywhere; `transform-origin` set deliberately for FLIP/fusion.
- [ ] `will-change` set just before the animation and restored/cleared after — never left on.
- [ ] WAAPI keyframe arrays sampled at ~48 steps; more causes first-frame hitches on slow devices.
- [ ] Start state pinned synchronously; heavy keyframe construction deferred one rAF.
- [ ] Loops write styles directly, throttle paints, and stop when hidden/offscreen/paused/reduced-motion.
- [ ] Every timer/rAF/animation has a cleanup path; `cancel()` animations before clearing inline styles.
- [ ] WAAPI `linear()` easings have cubic-bezier fallbacks.
- [ ] Open/close durations are deliberately asymmetric; exits commit fast.
- [ ] Repeated transitions copy from `getComputedStyle` defaults or tokens; never leave stale inline `transition`/`transform`/`opacity`.

## Common mistakes

- Animating `left`/`width`/`top`/`height` in a loop, or transitioning `transform` while the pointer drives it (lag).
- Using a spring on opacity, or a slow symmetrical close.
- Setting the end state first and flashing it for one frame before the animation starts.
- Clearing inline styles before `animation.cancel()`, or leaving `will-change` permanently.
- Forgetting click suppression after a drag → double toggle/selection.
- Missing `touch-action: none` / `user-select: none` on pointer-drag controls (touch scrolls instead).
- Not guarding WAAPI easings with a fallback, or not guarding JS paths for reduced motion.
- Not cancelling rAF/timers on unmount/cancel; `setTimeout` left running on a detached element.

## References

- `references/tokens-and-springs.md` — exact spring token strings, generators, duration table, legacy/fluid token map.
- `references/recipes.md` — full implementations: WAAPI hero, menu/dialog fusion, FLIP pill, drag lenses, rAF loop patterns, helper API map.
- Monoloth reference: `frontend/src/motion.ts` (exports `springStep`, `lerp`, `remapWindow`, `revealElement`, `cancelReveal`, `settleGhost`, `readEasing`, `runAnim`, `placePillFluid`, `installSwitchDrag`, `installSliderDrag`, `installSegDrag`, `installNavDrag`, `installCardDrag`, `segPillRect`, `nearestSegIndex`, `nearestCardIndex`, `dragRatio`, `sliderRatio`, `syncSlider`, `motionMode`, `reducedMotion`), `frontend/src/seg.ts`, `frontend/src/overlay-fusion.ts`, `frontend/src/context-menu.ts` (`startMenuMorph`, `createMenuFusion`), `frontend/src/motion.test.ts`.
