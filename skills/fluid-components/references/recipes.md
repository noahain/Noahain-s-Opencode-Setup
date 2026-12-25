# Component recipes

## Contents

- [Menu fusion / morph](#menu-fusion--morph)
- [Dialog fusion](#dialog-fusion)
- [Switch exact spec](#switch-exact-spec)
- [Slider](#slider)
- [Segmented, nav, and card lenses](#segmented-nav-and-card-lenses)
- [Toast lifecycle](#toast-lifecycle)
- [Skeleton and PillLoader CSS](#skeleton-and-pillloader-css)
- [Reveal and ghost helpers](#reveal-and-ghost-helpers)
- [Motion prerequisites](#motion-prerequisites)
- [Monoloth source map](#monoloth-source-map)

## Menu fusion / morph

### CSS-transition anchor fusion (`createMenuFusion`)

Inputs: `menu`, `content`, `trigger`, `anchor` rect, `menuLeft`, `menuTop`, `onSettle`.

Open:
```ts
const menuRect = menu.getBoundingClientRect();
const contentRect = content.getBoundingClientRect();
const fullWidth = menuRect.width, fullHeight = menuRect.height, contentWidth = contentRect.width;
const endRadius = parseFloat(getComputedStyle(menu).borderTopLeftRadius) || 12;
const triggerRadius = parseFloat(getComputedStyle(trigger).borderTopLeftRadius) || 0;
const startRadius = Math.min(Math.min(anchor.width, anchor.height) / 2, triggerRadius || 10);
// remember trigger.style.transition/opacity; trigger.style.transition = 'none'; trigger.style.opacity = '0';
const offsetX = anchor.left - menuLeft, offsetY = anchor.top - menuTop;
const originX = anchor.left + anchor.width / 2 - contentRect.left;
const originY = anchor.top + anchor.height / 2 - contentRect.top;

menu.style.transition = 'none';
menu.style.width = `${anchor.width}px`;
menu.style.height = `${anchor.height}px`;
menu.style.minWidth = '0';
menu.style.borderRadius = `${startRadius}px`;
menu.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`;
menu.style.transformOrigin = 'top left';
menu.style.overflow = 'hidden';
menu.style.willChange = 'width, height, border-radius, transform';
content.style.width = `${contentWidth}px`;
content.style.transformOrigin = `${originX}px ${originY}px`;
content.style.transition = 'none';
content.style.opacity = '0';
content.style.transform = 'scale(0.86)';
void menu.offsetHeight; // pin before animating

requestAnimationFrame(() => {
  menu.style.transition =
    'width 0.5s var(--spring-hero), height 0.5s var(--spring-hero), border-radius 0.34s ease-out, transform 0.5s var(--spring-hero)';
  menu.style.width = `${fullWidth}px`;
  menu.style.height = `${fullHeight}px`;
  menu.style.borderRadius = `${endRadius}px`;
  menu.style.transform = 'translate3d(0px, 0px, 0px)';
  content.style.transition = 'opacity 0.22s ease-out 0.06s, transform 0.46s var(--spring-soft) 0.03s';
  content.style.opacity = '1';
  content.style.transform = 'scale(1)';
  settleTimer = setTimeout(settle, 520);
});

function settle() {
  if (closing) return;
  menu.style.transition = 'none';
  menu.style.width = menu.style.height = menu.style.minWidth = '';
  menu.style.borderRadius = menu.style.transform = '';
  menu.style.overflow = ''; menu.style.willChange = '';
  void menu.offsetHeight;
  menu.style.transition = '';
  content.style.width = content.style.transition = content.style.opacity = '';
  content.style.transform = content.style.transformOrigin = '';
  onSettle?.(); // attach liquid glass here, after resize ends
}
```

Close:
```ts
const current = menu.getBoundingClientRect();
const radius = parseFloat(getComputedStyle(menu).borderTopLeftRadius) || endRadius;
menu.style.transition = 'none';
menu.style.width = `${current.width}px`; menu.style.height = `${current.height}px`;
menu.style.minWidth = '0'; menu.style.borderRadius = `${radius}px`;
menu.style.transform = `translate3d(${current.left - menuLeft}px, ${current.top - menuTop}px, 0)`;
menu.style.overflow = 'hidden';
menu.style.willChange = 'width, height, border-radius, transform, opacity';
content.style.width = `${contentWidth}px`;
content.style.transformOrigin = `${originX}px ${originY}px`;
content.style.transition = 'opacity 0.1s ease-in, transform 0.22s ease-in';
content.style.opacity = '0'; content.style.transform = 'scale(0.86)';
void menu.offsetHeight;
menu.style.transition =
  'width 0.3s var(--spring-close), height 0.3s var(--spring-close), border-radius 0.26s ease-out, transform 0.3s var(--spring-close), opacity 0.1s ease-out 0.2s';
menu.style.width = `${anchor.width}px`; menu.style.height = `${anchor.height}px`;
menu.style.borderRadius = `${startRadius}px`;
menu.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`;
menu.style.opacity = '0';
revealTimer = setTimeout(revealTrigger, 190); // restore trigger opacity/transition
closeTimer = setTimeout(done, 310);
```
`cleanup()` sets closing, cancels rAF + all three timers, restores trigger. `close(done)` is idempotent (`if (closing) return`).

### WAAPI clip-path morph (`startMenuMorph`)

```ts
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
const sections = [...menu.querySelectorAll<HTMLElement>('.ws-menu__group')];
sections.forEach((section, index) => {
  const anim = runAnim(section,
    [{ opacity: '0', transform: 'translateY(4px)' }, { opacity: '1', transform: 'none' }],
    { duration: 220, delay: index * 30, easing: readEasing('--spring-soft', 'cubic-bezier(0.22, 1, 0.36, 1)'), fill: 'backwards' });
  if (anim) anims.push(anim);
});
main.onfinish = () => { for (const anim of anims) anim.cancel(); };
return anims;
```
Inset math: `fromTop = clamp(anchor.top - menuTop, 0, height)`, `fromLeft = clamp(anchor.left - menuLeft, 0, width)`, `fromBottom = clamp(height - (anchor.top + anchor.height - menuTop), 0, height)`, `fromRight = clamp(width - (anchor.left + anchor.width - menuLeft), 0, width)`; radius read from computed style (fallback 6), `anchorRadius = min(radius, min(anchor.width, anchor.height)/2)`.

### Menu keyboard and dismissal (`wireMenuKeys`)

- Items selector `.ws-menu__item:not(:disabled)`; focus first on open (`preventScroll` equivalent by focus before scroll).
- ArrowDown/ArrowUp wrap (`(index + 1) % len`, `index <= 0 ? len - 1 : index - 1`), Home=0, End=last; all preventDefault + stopPropagation when enabled.
- Escape preventDefault + close(true); Tab closes; printable single char (no ctrl/alt/meta) focuses first item whose trimmed text starts with the char.
- Close via `Escape` restores focus to trigger/previous focus; outside pointerdown/scroll/resize/staged scrim dismiss with `restoreFocus=false`.

## Dialog fusion

`openDialogFusion(dialog, anchorEl, onSettle)` returns false when not fluid/reduced/no anchor/tiny rect. Behavior:

1. `cleanupDialogFusion(dialog)` first; add `.is-fusing`; `dialog.style.transition = 'none'; transform = 'none'; opacity = '1'`. Measure target rect (must be ≥2px) and anchor rect.
2. `startRadius = min(min(anchor.w, anchor.h)/2, computed+parsed triggerRadius || 13)`, `endRadius = parsed dialog radius || 26`.
3. Pin dialog: `margin: 0; left/top = target; right/bottom = auto; width/height = target; transform: none;`.
4. Pin frame (`frameOf(dialog)` = `.modal__frame, .palette__frame`) `width/height = offsetWidth/offsetHeight`; `originX = anchor.centerX - frameBox.left`, `originY = anchor.centerY - frameBox.top`.
5. Animations (all `fill: 'both'`):
   - dialog: `width/height/transform` from anchor size + `translate3d(offsetX, offsetY, 0)` to target size + identity — 500ms `readEasing('--spring-hero', 'cubic-bezier(0.34, 1.56, 0.64, 1)')`;
   - dialog borderRadius start→end — 340ms `ease-out`;
   - dialog opacity 0→1 — 200ms `ease-out`;
   - frame `transformOrigin = originX originY`, opacity 0 + `scale(0.94)` → 1 — 460ms, delay 30ms, `--spring-soft` fallback `cubic-bezier(0.22, 1, 0.36, 1)`.
6. Timer 520ms: if same state and not closing: cancel animations, clear inline styles/frame, remove `.is-fusing`, `onSettle?.()`.
7. Close: requires state & `!closing` & canFuse; set `closing = true`, add `.is-fusing-closing`; capture current rect/radius; pin current rect/translate/radius/opacity; compute origin accounting for dialog border widths (`anchor.center - (target.left + borderLeft)`); reflow; run:
   - dialog size/transform current→anchor — 300ms `--spring-close` (fallback `cubic-bezier(0.32, 0.72, 0, 1)`);
   - borderRadius current→start — 260ms `ease-out`;
   - opacity keyframes `1@0, 1@0.6, 0@1` — 300ms `ease-in`;
   - frame `1/scale(1)` → `0/scale(0.94)` — 240ms `ease-in`.
8. Timer 310ms: cancel animations, clear frame, clear dialog styles keeping opacity, set `opacity = 0`, remove both classes, call `done()`.
9. `cleanupDialogFusion` listens to dialog `close`, cancels timers/animations, clears inline styles, removes classes. `.is-fusing` CSS: `transition: none !important`.

## Switch exact spec

### Geometry constants

| Constant | Value |
|---|---|
| `TRACK_W` / `TRACK_H` | 62 / 28 |
| `REST_W` / `REST_H` | 38 / 24 |
| `GLASS_W` / `GLASS_H` | 50 / 34 |
| `REST_PAD` | 2 |
| `REST_TRAVEL` | 20 (`62 − 38 − 2·2`) |

```ts
const ratio = dragRatio !== null ? dragRatio : checked ? 1 : 0;
const visualOn = dragRatio !== null ? dragRatio >= 0.5 : checked;
const glassActive = holding || pulsing;
const restLeft = 2 + ratio * 20;
const thumbW = glassActive ? 50 : 38;
const thumbH = glassActive ? 34 : 24;
const thumbLeft = restLeft - (thumbW - 38) / 2;
const thumbTop = (28 - thumbH) / 2; // rest 2, glass −3
```

### State

| State/ref | Kind | Role |
|---|---|---|
| `holding` | state | Pointer down → glass lens active |
| `pulsing` | state | 300ms glass after committed toggle; timer cleared on re-fire/unmount |
| `dragRatio` | state `number \| null` | Live drag 0–1; null when not dragging |
| `dragRef` | ref `{ startX, startRatio, moved }` | Drag bookkeeping without renders |
| `suppressClickRef` | ref boolean | Set after real drag; consumed by click/change |

### Event sequences

- **Click/keyboard:** pointerdown → `holding=true`, pointer capture, `dragRef={startX, startRatio, moved:false}`. Pointerup no move → `holding=false`, `dragRatio=null`; subsequent click hits sr-only checkbox → `onChange` → `triggerPulse()` + `onChange(checked)`. Keyboard Space fires same `onChange` path.
- **Drag:** moves `<3px` ignored. First ≥3px sets `moved=true`; each move `dragRatio = clamp(startRatio + dx/20, 0, 1)`; `visualOn` flips at 0.5. Release: `suppressClickRef.current = true`; commit `(dragRatio ?? checkedRatio) >= 0.5` if different from `checked`; `dragRatio=null`; `triggerPulse()` always; trailing click swallowed by wrapper `onClick` (consume flag + `preventDefault`) and checkbox `onChange` guard.
- **Hold without moving:** lens open while held; shrinks via click path's 300ms pulse.
- **pointercancel:** clear dragRef/holding/dragRatio, no commit, no suppress.
- **Disabled:** pointerdown returns early on `disabled || e.button !== 0`; checkbox `onChange` guards disabled.

### Visual strings (CSS variables in Monoloth)

- Track: absolute inset 0, pill radius, background `var(--accent)` when `visualOn` else `var(--fill-active)`; inset top shadow `rgb(0 0 0 / 0.14)` on / `0.18` off; transition background-color/box-shadow 0.25s ease-out.
- Thumb: absolute, left 0, pill radius, position via `translate3d(thumbLeft px, 0, 0)`; `width/height/top` from derived; rest background `#fff`, glass transparent; rest shadow `0 2px 6px rgba(0,0,0,.22), 0 0 1px rgba(0,0,0,.12)`; glass `backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06)` (+ `-webkit-`).
- Glass shadows (Monoloth tokenized accent variant):
  - Off: `0 4px 14px rgb(0 0 0 / .26)`, `0 0 0 0.75px rgb(255 255 255 / .16)`, `inset 0 1px 1px rgb(255 255 255 / .22)`, `inset 0 -1px 2px rgb(0 0 0 / .22)`.
  - On adds (replacing bottom shade): `0 0 0 0.75px white/.2`, `inset 0 1px 1px white/.28`, plus accent glows `inset 0 2px 3px accent/50%`, `inset 0 -2px 3px accent/55%`, `inset -2px 0 3px accent/45%`. (Origin BitChord used fixed iOS green rgb(50,215,75) at .5/.55/.45 — keep verbatim for exact match or theme via accent token, as Monoloth does.)
- Transitions:
  - Dragging (`dragRatio !== null`): `width 0.22s var(--spring-hero), height 0.22s var(--spring-hero), top 0.22s var(--spring-hero), background-color 0.18s ease-out, box-shadow 0.2s ease-out` — **no transform transition**.
  - Idle: `transform 0.42s var(--spring-hero), width 0.34s var(--spring-hero), height 0.34s var(--spring-hero), top 0.34s var(--spring-hero), background-color 0.22s ease-out, box-shadow 0.22s ease-out`.
- Focus ring: `input:focus-visible + .switch__track { outline: 2px solid var(--focus-ring); outline-offset: var(--focus-ring-offset); }`.
- Monoloth's delegated `installSwitchDrag` listens on document pointerdown/move/up/cancel/click/change, finds `.switch` label + `input[type=checkbox]` + `.switch__thumb`, reads geometry from CSS vars `--w-knob/--h-knob/--w-knob-glass/--h-knob-glass/--w-knob-travel/--h-switch` (fallbacks 38/24/50/34/20/28), toggles `is-holding`, `is-dragging`, `is-pulsing`, `is-visual-on`; `clearThumb` removes inline width/height/top/transform; timers in `WeakMap`.

## Slider

- Markup: `.slider > input[type=range] + .slider__track > .slider__fill` + `.slider__handle` (or equivalent siblings). CSS geometry vars: `--h-slider 28`, `--h-slider-track 12`, `--w-slider-handle/h 38/24`, `--w-slider-lens/h 50/34`.
- `oninput`: `syncSlider` sets `--slider-ratio = clamp01((value - min) / (max - min))` on `.slider`.
- Fill: full-width accent pill clipped by `clip-path: inset(0 calc((1 - var(--slider-ratio, 0)) * 100%) 0 0)`; transition clip-path `var(--dur-slow) var(--ease-spring)` legacy / `0.42s var(--spring-hero)` fluid; `transition: none` while `.is-dragging`.
- Handle: left `calc(2px + (100% - 38px - 4px) * ratio)`; top centered; 38×24 pill; white bg + rest shadow. Fluid hold (`.is-holding .slider__handle`): top = `(28 − 34)/2`, size 50×34, `transform: translate3d((38 − 50)/2 = −6px, 0, 0)` (widths: `(w-slider-handle − w-slider-lens)/2`; keeps the 50px lens centered over the 38px resting pill), transparent bg, backdrop blur `blur(0.6px) saturate(1.35) contrast(1.06)`, off glass shadows + accent inner glows (same as switch on state).
- Fluid transitions: base handle left 0.42s hero, width/height/top/transform 0.34s hero, bg 0.22s ease-out, shadow 0.22s ease-out; `.is-dragging` widths/heights/top/transform 0.22s hero, bg 0.18s, shadow 0.2s. Track inset top shadow.
- Pointer JS: delegated document pointerdown on `.slider input[type=range]` (enabled, primary, fluid + !reduced) → `syncSlider`, `drag={slider, pointerId, startX, moved:false}`, add `is-holding`; pointermove ≥3px adds `is-dragging`; pointerup removes both; cancel on pointercancel/lostpointercapture/window blur. Native input keeps keyboard/touch value handling.

## Segmented, nav, and card lenses

### Segmented (`.seg`)

- Indicator: absolute at `left: active.offsetLeft; width: active.offsetWidth` with track padding `2px` top/bottom/left; injected first child `.seg__indicator` + `has-indicator` hides active button's own fill.
- Fluid indicator transitions: `left 0.42s hero, width 0.42s hero, top 0.34s hero, bottom 0.34s hero`; `.is-dragging` only top/bottom `0.22s`; `.is-instant { transition: none }`.
- Drag: buttons collected from `.seg button`; rects `{left: offsetLeft, width: offsetWidth}`; active rect = button with `aria-pressed="true"`. `applyLens(indicator, rect)` sets `left = rect.left − 6`, `width = rect.width + 12`, `top = -2px`, `bottom = -2px` (and clears transform/height). `clearLens` sets left/width to rect and clears top/bottom.
- Motion: pointerdown → `is-holding`, applyLens(active rect); pointermove ≥3px adds `is-dragging`, captures on container, `event.preventDefault()`, x = `clientX − containerRect.left`, rect = `segPillRect(rects, x)` (centres anchors; clamp outside; linear interpolation of left/width between adjacent centres).
- Release: target index = moved ? `nearestSegIndex(rects, x)` : downIndex. If not moved: active → clearLens; inactive → pulse(target). If moved: changed = target not active; if changed set `aria-pressed` on all (target true), pulse; else clearLens(active rect). Suppress trailing click with `suppressClickContainer` cleared on next macrotask (`setTimeout 0`); if changed call `target.click()` (trusted event check prevents recursion). `pulse`: remove classes, add `is-pulsing`, applyLens(target rect), timer 300ms → remove class + clearLens(live active rect). pointercancel clears and restores active rect.
- Click pulse for non-drag selection: capture-phase document click; ignore untrusted, non-fluid, reduced, zero-size, already pulsing, already active; pulse(target rect).
- `syncSegIndicator(container, instant)` re-syncs after state changes; instant path: add `.is-instant`, place, force layout (`getBoundingClientRect()`), rAF remove class.

### Settings nav (`.settings__nav`)

- Indicator `.settings__nav-indicator` injected as first child (`:scope >`); buttons `.settings__nav button`, active class `.is-active`; indicator radius `--radius-lg`, fill-active.
- `syncNavIndicator` uses `offsetLeft/offsetTop/offsetWidth/offsetHeight`.
- Fluid transitions: base `top 0.42s hero, height 0.42s hero, left 0.34s hero, width 0.34s hero`; `.is-dragging` left/width `0.22s`; `.is-instant` none.
- Lens: `applyLens` left = rect.left − 6, width = rect.width + 12, top = rect.top − 2, height = rect.height + 4. Drag uses vertical `segPillRect` over `{left: rect.top, width: rect.height}` and x/side from first rect's left/width: final `{ left: side.left, top: interp.left, width: side.width, height: interp.width }`. Release/commit/pulse/reset mirrors segmented; reset on pointercancel, lostpointercapture, window blur.

### Choice cards (`.skin-list, .color-list, .agent-list` + `.card-indicator`)

- Item shape per list: `skin-option` (button is card), `color-option > color-option__pick`, `agent-choice > agent-choice__pick`; `cardItems(container)` returns `{card, button}[]`; `cardRect` accumulates `offsetLeft/offsetTop` up to container + offsetWidth/Height.
- `syncCardIndicator` appends `.card-indicator` (absolute, z-index 2, border 1px accent + inset ring, radius `--radius-lg`, transparent bg, pointer-events none) and adds `has-card-indicator`; places at active card rect; no active → opacity 0 + zero size; instant path `is-instant` + reflow + rAF.
- Fluid transitions: left/top/width/height 0.42s hero; `.is-dragging` 0.22s each; `.is-instant` none. `is-holding/is-pulsing` indicator → `border-color: transparent; background: transparent; backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06);` glass shadow (off-glass list).
- Lens: `applyLens` `left = rect.left − 6, top = rect.top − 2, width = rect.width + 12, height = rect.height + 4`; dragging picks `nearestCardIndex(rects, clientX − base.left, clientY − base.top)` (squared distance to centres). Release commits clicked button if not already active (`aria-pressed="true"` check) with pulse 300ms; unchanged clears to active rect. Suppress/suppress timer + trusted check.
- Selected tile affordance: `.has-card-indicator` active `.skin-option`/color tile gets `background: var(--surface-raised); border-color: var(--line-subtle); box-shadow: var(--surface-shadow)`. Agent-list exception: `.agent-list.has-card-indicator .agent-choice.is-default` gets `background: var(--fill-subtle); border-color: transparent;` with no shadow.

### Palette indicator

`.palette__indicator`: absolute at `top: 0; left: 0; border-radius: var(--radius-md); background: var(--fill-active); box-shadow: inset 0 0 0 1px var(--line-subtle);`, z-index 0 behind items (items z-index 1). Transitions `transform`, `width`, `height` — legacy `var(--dur-structural) var(--ease-in-out)`, fluid `0.26s var(--spring-soft)`; `.is-instant` disables transition. `.palette__list.has-indicator .palette__item.is-active` becomes transparent (no bg/ring) so the indicator shows through; without an indicator active rows use `background: var(--fill-active); color: var(--fg-strong); box-shadow: inset 0 0 0 1px var(--line-subtle);` and active/hover icons use `--accent-text`. Palette uses `dialog.palette` fusion and its search field (radius, focus ring).

## Toast lifecycle

### Monoloth reference (`frontend/src/toast.ts`)

Monoloth stacks toasts; there is no single-slot replacement or action button. Behavior:

```ts
// Behavioral outline of Monoloth's show(message)
const toast = document.createElement('div');
toast.className = 'toast is-entering';
toast.setAttribute('role', 'status');
// append .toast__msg span with message
const previous = toastRects(host, toast);      // measure existing non-leaving siblings
host.appendChild(toast);
const glassCleanup = enhanceLiquidGlass(toast);
void toast.offsetWidth; toast.classList.remove('is-entering'); // enter transition runs
settleToasts(previous);                        // FLIP siblings: transform .34s var(--spring-soft), cleanup 380ms / 180ms
window.setTimeout(remove, 4500);               // 4.5s auto-dismiss

function remove(): void {
  if (toast.classList.contains('is-leaving') || !toast.isConnected) return;
  const siblings = toastRects(host, toast);
  if (reducedMotion()) { glassCleanup(); toast.remove(); settleToasts(siblings); return; }
  const rect = toast.getBoundingClientRect();
  Object.assign(toast.style, { position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`,
    width: `${rect.width}px`, height: `${rect.height}px`, margin: '0' });
  void toast.offsetWidth;
  toast.classList.add('is-leaving');           // opacity 0 + translate3d(0,6px,0) scale(.97)
  settleToasts(siblings);
  window.setTimeout(() => { glassCleanup(); toast.remove(); }, motionMode() === 'fluid' ? 260 : 220);
}
```

CSS timing for fluid: enter `opacity .18s ease-out, transform .34s var(--spring-soft)`; leave `opacity .18s ease-in, transform .26s var(--spring-close)`.

### BitChord origin pattern (single-slot store with defined helper)

Use this when the design wants one toast at a time with an optional action and 3.2s auto-dismiss:

```ts
let currentToastId = 0;
let currentToastEl: HTMLElement | null = null;
let toastTimer: number | undefined;

function transitionEndOrTimeout(el: HTMLElement, ms: number, done: () => void): void {
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    el.removeEventListener('transitionend', onEnd);
    window.clearTimeout(fallback);
    done();
  };
  const onEnd = (event: TransitionEvent) => { if (event.target === el) finish(); };
  el.addEventListener('transitionend', onEnd);
  const fallback = window.setTimeout(finish, ms);
}

export function toast(
  message: string,
  action?: { label: string; run: () => void },
  ms = 3200
): void {
  const id = ++currentToastId;
  window.clearTimeout(toastTimer);
  currentToastEl?.remove();
  const el = document.createElement('div');
  el.className = 'toast is-entering';
  el.setAttribute('role', 'status');
  const msg = document.createElement('span');
  msg.className = 'toast__msg';
  msg.textContent = message;
  el.appendChild(msg);
  if (action) {
    const btn = document.createElement('button');
    btn.className = 'toast__action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => { action.run(); dismiss(id); });
    el.appendChild(btn);
  }
  document.getElementById('toasts')?.appendChild(el);
  currentToastEl = el;
  void el.offsetWidth;                       // force style so transition runs
  el.classList.remove('is-entering');
  toastTimer = window.setTimeout(() => dismiss(id), ms);

  function dismiss(targetId: number): void {
    if (targetId !== currentToastId || !el.isConnected) return; // stale-timer guard
    currentToastId += 1;                     // invalidate any other pending dismissals
    window.clearTimeout(toastTimer);
    el.classList.add('is-leaving');
    transitionEndOrTimeout(el, 320, () => {
      el.remove();
      if (currentToastEl === el) currentToastEl = null;
    });
  }
}
```

Accessibility: `role="status"` on each toast (single-slot variant may put `aria-live="polite"` on the wrapper instead), action is a real `<button>` that runs then dismisses, wrapper `pointer-events: none` / toast `pointer-events: auto`, message text truncates (`min-w-0`/ellipsis). Enter/leave classes trigger CSS transitions; force layout between append and removing `.is-entering`.

## Skeleton and PillLoader CSS

Monoloth's only skeleton is `.media__skeleton` in `shell.css`:

```css
.media__skeleton {
  position: absolute; left: 50%; top: 50%;
  width: min(420px, 70%); height: min(260px, 55%);
  transform: translate(-50%, -50%);
  border-radius: var(--radius-sm); background: var(--fill);
  overflow: hidden; pointer-events: none;
}
.media__skeleton::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(100deg, transparent,
    color-mix(in srgb, var(--c-ink) 10%, transparent), transparent);
  transform: translateX(-100%);
  animation: media-skeleton-sweep 1.4s var(--ease-in-out) infinite;
  will-change: transform;
}
@keyframes media-skeleton-sweep { to { transform: translateX(100%); } }
```

BitChord origin recipes (token names adapted to Monoloth-style vars):

```css
/* Durations (1.5s shimmer, 0.9s pill wave) are suggested starting points; the origin docs give proportions only. */
.skeleton-block {
  position: relative; overflow: hidden; pointer-events: none;
  border-radius: 4px; background: var(--fill);
}
.skeleton-block::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(100deg, transparent,
    color-mix(in srgb, var(--c-ink) 10%, transparent), transparent);
  transform: translateX(-100%);
  animation: skeleton-shimmer 1.5s linear infinite;
  will-change: transform;
}
@keyframes skeleton-shimmer { to { transform: translateX(100%); } }

.skeleton-line { display: flex; align-items: center; } /* height = real line-height */
.skeleton-line__bar { height: 0.75em; border-radius: 3px; } /* width set inline */

.pill-loader {
  display: inline-flex; align-items: center; justify-content: space-between;
  width: var(--size, 20px); height: var(--size, 20px);
  color: currentColor;
}
.pill-loader__bar {
  width: 18%; height: 78%; border-radius: var(--radius-pill);
  background: currentColor; transform-origin: center;
  animation: pill-wave 0.9s ease-in-out infinite;
  animation-delay: calc(var(--i, 0) * 160ms);
}
@keyframes pill-wave {
  0%, 100% { transform: scaleY(0.38); opacity: 0.7; }
  50% { transform: scaleY(1); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .skeleton-block::after { display: none; }
  .pill-loader__bar { animation: none; }
}
```

Markup: `<span class="skeleton-block" aria-hidden="true">` / `<span class="skeleton-line" aria-hidden="true"><span class="skeleton-line__bar" style="width:60%"></span></span>` / `<span class="pill-loader" aria-hidden="true"><span class="pill-loader__bar" style="--i:0"></span><span class="pill-loader__bar" style="--i:1"></span><span class="pill-loader__bar" style="--i:2"></span></span>`. `SkeletonLine` row height must equal the real text's line-height; skeleton bar height ~75% of font size.

## Reveal and ghost helpers

Component usage:
- Lists after filesystem/settings changes: reveal new rows/files with `revealElement(el, { y: 4 })` fluid 320ms; displaced siblings use FLIP transform transitions rather than re-render.
- Tabs, workspace rows, file tree rows drag ghost: `.tab-ghost`, `.ws-menu__ghost`, `.file-ghost`, `.group-ghost`; clone strips inline `style`; add `is-picked` for pickup scale; on release call `settleGhost(ghost, targetRect)` with target top-left, or `null` to drop. `settleGhost` removes on finish/cancel.

## Motion prerequisites

Self-contained copies of the motion helpers these recipes call (same as `fluid-motion`; load that skill for deeper motion work):

```ts
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const remapWindow = (p: number, start: number, duration: number) =>
  duration <= 0 ? (p >= start ? 1 : 0) : clamp01((p - start) / duration);
const CRITICAL_OMEGA = 7.5;
const CRITICAL_NORM = 1 - (1 + CRITICAL_OMEGA) * Math.exp(-CRITICAL_OMEGA);
export function springStep(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return (1 - (1 + CRITICAL_OMEGA * u) * Math.exp(-CRITICAL_OMEGA * u)) / CRITICAL_NORM;
}

export type MotionMode = 'legacy' | 'fluid';
export function motionMode(): MotionMode {
  if (typeof document === 'undefined') return 'fluid';
  return document.documentElement.dataset.motion === 'legacy' ? 'legacy' : 'fluid';
}
export function reducedMotion(): boolean {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}
const easingCache = new Map<string, string>();
export function readEasing(varName: string, fallback: string): string {
  const hit = easingCache.get(varName);
  if (hit !== undefined) return hit;
  const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim() || fallback;
  easingCache.set(varName, value);
  return value;
}
export function runAnim(el: HTMLElement, keyframes: Keyframe[],
  options: KeyframeAnimationOptions, fallbackEasing = 'cubic-bezier(0.22, 1, 0.36, 1)'): Animation | null {
  if (typeof el.animate !== 'function') return null;
  try { return el.animate(keyframes, options); }
  catch { return el.animate(keyframes, { ...options, easing: fallbackEasing }); }
}

const revealAnims = new WeakMap<HTMLElement, Animation>();
export function cancelReveal(el: HTMLElement): void {
  const animation = revealAnims.get(el);
  if (!animation) return;
  animation.cancel();
  revealAnims.delete(el);
}
export interface RevealOptions { x?: number; y?: number; scale?: number; duration?: number; delay?: number; easing?: 'spring' | 'out'; }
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
  const animation = runAnim(el,
    [{ opacity: '0', transform: from }, { opacity: '1', transform: 'none' }],
    { duration, delay: options.delay ?? 0, easing, fill: 'backwards' });
  if (animation) {
    revealAnims.set(el, animation);
    animation.onfinish = () => { if (revealAnims.get(el) === animation) revealAnims.delete(el); };
    animation.oncancel = () => { if (revealAnims.get(el) === animation) revealAnims.delete(el); };
  }
  return animation;
}

export function settleGhost(ghost: HTMLElement, target: { left: number; top: number } | null): void {
  if (!ghost.isConnected) return;
  if (reducedMotion() || motionMode() !== 'fluid' || typeof ghost.animate !== 'function') {
    ghost.remove(); return;
  }
  ghost.classList.remove('is-picked');
  const from = ghost.getBoundingClientRect();
  ghost.style.transform = 'none';
  ghost.style.left = `${from.left}px`;
  ghost.style.top = `${from.top}px`;
  const dx = target ? target.left - from.left : 0;
  const dy = target ? target.top - from.top : 10;
  const easing = readEasing('--spring-soft', 'cubic-bezier(0.22, 1, 0.36, 1)');
  const animation = runAnim(ghost,
    [{ transform: 'translate3d(0px, 0px, 0)', opacity: '1' },
     { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.96)`, opacity: '0' }],
    { duration: target ? 240 : 160, easing });
  if (!animation) { ghost.remove(); return; }
  animation.onfinish = () => ghost.remove();
  animation.oncancel = () => ghost.remove();
}

const pillTimers = new WeakMap<HTMLElement, number>();
function cancelPillFlight(pill: HTMLElement): void {
  const timer = pillTimers.get(pill);
  if (timer !== undefined) { window.clearTimeout(timer); pillTimers.delete(pill); }
  pill.style.transition = ''; pill.style.transform = '';
  pill.style.willChange = ''; pill.style.transformOrigin = '';
}
export function placePillFluid(pill: HTMLElement, left: number, width: number, instant: boolean): boolean {
  if (instant) { cancelPillFlight(pill); return false; }
  if (width <= 0 || motionMode() !== 'fluid' || reducedMotion()) return false;
  if (!pill.style.width || pill.style.width === '0px') return false;
  const parent = pill.offsetParent as HTMLElement | null;
  if (!parent) return false;
  const parentRect = parent.getBoundingClientRect();
  const prevRect = pill.getBoundingClientRect();
  const prevLeft = prevRect.left - parentRect.left;
  const prevWidth = prevRect.width;
  if (prevWidth <= 0) return false;
  const timer = pillTimers.get(pill);
  if (timer !== undefined) window.clearTimeout(timer);
  pill.style.transition = 'none';
  pill.style.left = `${left}px`;
  pill.style.width = `${width}px`;
  if (Math.abs(prevLeft - left) < 1 && Math.abs(prevWidth - width) < 1) { cancelPillFlight(pill); return true; }
  pill.style.transformOrigin = 'left center';
  pill.style.transform = `translate3d(${prevLeft - left}px, 0, 0) scaleX(${prevWidth / width})`;
  pill.style.willChange = 'transform';
  void pill.offsetHeight;
  pill.style.transition = 'transform .42s var(--spring-hero)';
  pill.style.transform = 'translate3d(0px, 0px, 0px) scaleX(1)';
  pillTimers.set(pill, window.setTimeout(() => cancelPillFlight(pill), 460));
  return true;
}
```

## Monoloth source map

| Component | Monoloth files |
|---|---|
| Context/workspace menus, row drag, keyboard | `frontend/src/context-menu.ts`, `groups.ts`, `sidebar.ts`, `components.css` (`.ws-menu`), `shell.css` |
| Dialog / palette / confirm | `frontend/src/dialog.ts`, `overlay-fusion.ts`, `components.css` (`dialog.modal`, `dialog.palette`, `.palette__*`) |
| Font picker / select | `frontend/src/font-picker.ts`, `font-picker.ts` uses `createMenuFusion` and glass |
| Toasts | `frontend/src/toast.ts`, `components.css` (`.toast`, `.toasts`), `shell.css` |
| Switch / slider / segmented / nav / cards motion | `frontend/src/motion.ts` (`install*Drag`, `segPillRect`, `nearest*`, `dragRatio`, `syncSlider`), `frontend/src/seg.ts` (`sync*Indicator`, `cardItems`, `cardRect`), `components.css` fluid blocks |
| Tooltip | `frontend/tooltip.js`, `components.css` (`.tip`), `motion.ts` / `context-menu.ts` fusion |
| Reveal / ghost / pill | `frontend/src/motion.ts` (`revealElement`, `cancelReveal`, `settleGhost`, `placePillFluid`) |
| Glass enhancement | `frontend/src/liquid-glass.ts` (`enhanceLiquidGlass`, `installLiquidGlassDialogs`) |
