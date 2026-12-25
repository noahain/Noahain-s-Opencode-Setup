---
name: fluid-components
description: Use when building or restyling interactive UI components — context menus, selects/font pickers, dialogs and confirms, toasts, switches, sliders, segmented controls, settings nav, choice cards, tabs, tooltips, checkboxes, skeletons/loaders, or reveal/ghost animations — in a Monoloth/BitChord/fluid-styled app (including Monoloth itself). Covers morph recipes, drag-lens state machines, click suppression, keyboard/ARIA contracts, and cleanup. Not for backend APIs or generic React/Tailwind/Material/Bootstrap component work.
---

# Fluid Components

Components are thin consumers of the token system (`fluid-system`) and motion engine (`fluid-motion`). They share one contract: styling only through tokens, real semantic elements/ARIA, state driven by attributes rather than ad-hoc branches, overlays above content with correct focus/Escape behaviour, and motion that grows from its trigger and cleans up completely.

Reference implementation: Monoloth (`frontend/src/context-menu.ts`, `dialog.ts`, `toast.ts`, `motion.ts`, `seg.ts`, `font-picker.ts`, `overlay-fusion.ts`; `frontend/components.css`, `shell.css`). Origin specs: BitChord `frontend-components.md` (React/Tailwind; APIs referenced as React shapes, mechanics are framework-agnostic).

## Shared ground rules

- **Tokens only.** Components reference design tokens (`--fg-*`, `--fill-*`, `--line-*`, `--surface-*`, `--menu-*`, `--accent*`, springs, type/radius/size tokens). No hardcoded colours, radii, shadows, or durations. If a value has no token, add the token.
- **Overlays sit above content with z tokens.** Monoloth: `--z-sticky 100`, `--z-chrome 200`, `--z-overlay 1000`, `--z-modal 2000`, `--z-tooltip 3000`. Use native `<dialog>` + `::backdrop` for modals/palette (CSS `@starting-style` + `allow-discrete` handles enter/exit), or teleport to body where dialog semantics don't fit.
- **Anchors, not self-refs.** Menu-like components take the trigger element (anchor rect + radius) and position/morph relative to it; return focus to the trigger on keyboard close.
- **Attribute is the source of truth.** Pressed/selected styling hangs off `aria-pressed="true"`, `aria-expanded`, `aria-checked`, `.is-active` — not redundant JS classes. Pointer lenses and native inputs share the same state.
- **Accessibility built in.** Real `role="menu"`/`menuitem`/`menuitemradio`, labelled/described-by dialogs, `alertdialog` where interrupting, `role="status"` live-region toasts, native inputs under custom switches/sliders/checkboxes, `:focus-visible` rings in the focus token, reduced-motion/reduced-transparency guards. (Explicit `aria-modal` and `<form>`-mode submit are BitChord-origin additions; Monoloth relies on native `<dialog>.showModal()`.)
- **Single exit contract.** Every close/remove path cancels timers, rAF, WAAPI animations, pointer captures, glass cleanups, and overlay locks exactly once, restores trigger visibility/styles, and fires `onClose` once. `dismiss` is idempotent while closing.
- **Motion from tokens, gated.** Fluid behavior is wrapped in `motionMode() === 'fluid' && !reducedMotion()` in JS and `[data-motion="fluid"]` in CSS; legacy path stays functional.

## Drag-lens interaction law (shared by switch/slider/segmented/nav/cards)

1. Only primary button, enabled, fluid + not reduced-motion. `touch-action: none; user-select: none` on the control.
2. `pointerdown`: add `is-holding`, expand the indicator/thumb to lens geometry around the *active item*, not the pointer. Pointer-capture timing differs by control: **switch** captures on `pointerdown`; **slider** tracks via document-level state without capture; **segmented / nav / cards** capture the container only once movement crosses the 3px drag threshold (so plain clicks still hit buttons). Capture on pointerdown only when the control owns the whole press; capture on threshold when clicks must pass through to children.
3. Movement under **3px** is a click, not a drag. Past 3px add `is-dragging`, `event.preventDefault()`, and drive geometry 1:1 from the pointer (no transition on that property while dragging).
4. Release: commit only if the target differs from current; otherwise snap back. On commit keep the lens open ~**300ms** (`is-pulsing`) then settle to rest geometry. Track timers per element in a `WeakMap` and cancel on re-entry/cleanup.
5. Swallow the synthetic click after a real drag (capture-phase click handler with `preventDefault/stopPropagation`; also consume a suppression flag in the input `change` handler) so the control never double-toggles.
6. Cancel/reset paths clear drag/holding state without committing. Monoloth reference: switch handles `pointercancel`; slider and nav/cards handle `pointercancel` + `lostpointercapture` + window `blur`; segmented handles `pointercancel` (no `lostpointercapture`/`blur` handler in the current installer). New controls should handle all three reset events.
7. Programmatic commits that use `target.click()` must be distinguished from user clicks (`event.isTrusted`).
8. Initial/sync placement uses an `.is-instant` class (`transition: none`), forced reflow + one rAF before removing it.

Exact geometry, event sequences, shadows, transitions, and inline motion prerequisites for each control are in `references/recipes.md`.

## Component catalogue

### 1. Context menu / workspace menu (morphs from trigger)

Anatomy: `.ws-menu` panel (`role="menu"`), grouped rows (`.ws-menu__group`), items/buttons `.ws-menu__item` with optional icon, label, description/shortcut, destructive flag, disabled state; optional header/quick actions; focusable container (`tabIndex = -1`).

Behaviour:
- Position relative to trigger/pointer with viewport clamp (8px padding), max-height capped to viewport; `matchWidth` sets min-width to anchor width. Transform-origin follows placement.
- Dismiss on outside `pointerdown` (capture), any `scroll` not inside the panel, window `resize`, `Escape` (`stopPropagation` so it doesn't close an underlying dialog), and a transparent scrim one z-step below.
- Keyboard: focus first item on open (`preventScroll`), ArrowUp/Down wrap skipping disabled items, Home/End, single-character typeahead on label, Tab closes, Escape closes and returns focus to trigger.
- Row reorder (workspace list): pointer drag with FLIP shift of displaced rows (`translateY(delta)` → transition `transform .3s var(--spring-soft)` in fluid / `var(--dur) var(--ease-in-out)` legacy, cleanup 340ms/220ms), ghost stripped of inline styles; drop commits order.
- Pointerdown inside the menu on non-buttons focuses the menu so keys keep working.

Motion:
- Fluid morph from trigger: `createMenuFusion` pins panel at the trigger rect/radius, hides trigger, animates to natural size over 0.5s `--spring-hero` (+ radius 0.34s ease-out, content scale 0.86→1 with delayed `--spring-soft`); close collapses to trigger in 0.3s `--spring-close`, trigger revealed at 190ms, removed at 310ms; settle at 520ms clears inline styles then attaches liquid glass (`enhanceLiquidGlass`).
- Non-element anchor: WAAPI 48-step critically-damped clip-path morph (`startMenuMorph`, 500ms linear, groups 220ms `--spring-soft` 30ms stagger, 4px rise). Reduced motion: render directly with plain entrance.
- Glass/frosted skins: apply backdrop filter + sheen + specular shadow from skin tokens; nested glass inside glass dialogs needs a more opaque fill (`.font-menu` uses overlay at 86%).

Gotchas: exit must be cancellable/safe if reopened; cancel animations before clearing styles; `cleanup` restores trigger opacity/transition; ensure glass cleanup runs on remove.

### 2. Dialog and ConfirmDialog

Anatomy: native `<dialog class="modal">` or `<dialog class="palette">` with `.modal__frame`/`.palette__frame`; header (title, close icon button), body, footer/actions. Monoloth modal width/height `min(680px, available)`, palette `min(560px, available)` offset 12vh, radius `--radius-xl` (26px), border `--skin-dialog-border`, background `--skin-dialog-bg`.

Behaviour:
- `showModal()`; close via Escape, backdrop click (Monoloth requires pointerdown to start on the dialog and click target === dialog), or close button; `role="alertdialog"` for interrupting questions with the default/confirm button autofocused; `aria-labelledby`/`aria-describedby` wired to unique ids. Monoloth button order is caller-supplied with primary first in its `showConfirm` (`['OK', 'Cancel']`, `defaultIndex: 0`); BitChord origin puts Cancel first, primary last, and adds explicit `aria-modal` plus `onSubmit` form mode (frame renders as `<form>`, Enter submits, primary `type="submit"`). Add form mode/`aria-modal` when adopting the origin Dialog; in JSX/React use the same contract.
- Focus trap is not included in the origin Dialog — add one in hosts that need it; Confirm auto-focuses confirm/default button.
- `ConfirmDialog` supports "Don't show again": remember in storage (try/catch so private mode just asks again) and bypass the prompt next time; Monoloth stores dialog suppression prefs in app config.
- Button tones: secondary (quiet fill → hover fill), primary (accent fill, contrast text), destructive (error fill, white text); disabled stops hover/active response.

Motion:
- Native dialog CSS transitions with `allow-discrete` + `@starting-style`: fluid open opacity 0.3s ease-out + transform 0.3s `--spring-soft`; close opacity/transform 0.18s `ease-in` / `--spring-close`; backdrop blur `--blur-overlay` fades with opacity.
- Trigger fusion (`openDialogFusion` / `closeDialogFusion`): dialog morphs from trigger rect/radius over 500ms `--spring-hero`, frame scales 0.94→1 from the trigger centre (460ms, 30ms delay, `--spring-soft`); close 300ms `--spring-close`, opacity holds to 60% then fades, done at 310ms. Cancel animations before clearing inline styles.

### 3. Select / font picker (custom pop-up button)

Never leave native `<select>` popups in a custom dark UI — OS renders them light/system-font on Windows. Build on the Menu:
- Trigger shows current label + chevron glyph; `aria-haspopup="menu"`, `aria-expanded`; quaternary/subtle fill, radius 6px, body type.
- Menu opens anchored (`matchWidth`); chosen option gets check mark (`menuitemradio` + `aria-checked`); selecting closes, calls `onChange` only if changed, and returns focus to the trigger.
- Font picker variant: searchable dropdown with search field pinned on top, sections/groups, scrollable list, morph/glass shared with menu; clicking a row label opens it; consistent with select semantics.

### 4. Toasts

Two implementations exist in the sources — pick one contract and keep it consistent:

**Monoloth reference (`show(message)` in `toast.ts`):**
- Stacks toasts in `#toasts` (`.toasts` fixed right/bottom `--space-lg`, flex column, gap `--space-sm`, `pointer-events: none`); each `.toast` is `role="status"`, width `--w-toast` 320px, padding 8/12px, 1px `--surface-line`, radius `--radius-lg` (16px), `--surface-bg`, `--surface-shadow`, 11px text, `pointer-events: auto`.
- Creates `div.toast.is-entering` with `.toast__msg`, calls `enhanceLiquidGlass(toast)`, forces reflow, removes `is-entering`. Siblings animate to new positions via FLIP `settleToasts` (`transform .34s var(--spring-soft)` fluid, cleanup 380ms / 180ms legacy, skipped under reduced motion).
- Auto-removes after **4500ms**: pins the toast's current rect fixed, adds `.is-leaving` (opacity 0 + `translate3d(0,6px,0) scale(0.97)`; fluid exit opacity 0.18s ease-in + transform 0.26s `--spring-close`), settles siblings, calls glass cleanup and removes after 260ms fluid / 220ms legacy; reduced motion removes immediately. No action buttons, no id guard (each toast owns its own closure timer; new toasts stack instead of replacing).
- `copyText(text, doneMessage?, failMessage = 'Could not copy')` lives in `clipboard.ts`: writes to `navigator.clipboard`, toasts failure always, success only when `doneMessage` is given, returns `Promise<boolean>`.

**BitChord origin pattern (single-slot store):**
- Module-level store + `toast(message, action?, ms = 3200)` callable anywhere; one toast at a time, auto-dismiss after 3.2s. Timer captures the toast id and only clears if it is still current, so a stale timer cannot kill a newer toast. `role="status"` + `aria-live="polite"`; wrapper `pointer-events: none`, pill `pointer-events: auto`; optional action pill ("Show", "Undo") runs then dismisses; message truncates (`min-w-0`). Complete store/helper code is in `references/recipes.md` (clearly labelled origin pattern).

### 5. Switch (LiquidSwitch)

Geometry (px tokens): track 62×28, rest thumb 38×24 (wide pill), glass lens 50×34 (overhangs track 3px top/bottom), pad 2, travel 20. Native `<input type="checkbox">` is visually hidden but owns keyboard/SR state; visuals `aria-hidden`; pointer handling on the label wrapper (`touch-action: none`, `user-select: none`).

- Simple click/keyboard: pointerdown → holding (lens expands immediately), capture; pointerup without ≥3px move → release; click hits checkbox → `change` fires `triggerPulse()` (300ms lens) + `onChange(checked)`.
- Drag: `ratio = clamp01(startRatio + dx/20)`; `visualOn = ratio >= 0.5`; thumb size/top/position centered over the resting pill (`thumbLeft = restLeft - (thumbW - restW)/2`); release commits `ratio >= 0.5` only if it differs from checked; always pulse 300ms; swallow trailing click twice (wrapper capture + checkbox change guard).
- Pointercancel resets drag/hold/ratio without commit. Disabled/right-click ignored.
- Look: white thumb + soft drop shadow at rest; track `--fill-active` off / accent on, inset top shadow. Holding/pulsing: transparent thumb with `backdrop-filter: blur(0.6px) saturate(1.35) contrast(1.06)`, white rim `0 0 0 0.75px white/16-20%`, inset top light, outer drop; when on, inner accent glows (Monoloth derives from `--accent` at 45–55%, origin hardcoded iOS green RGBs). Track transitions 0.25s ease-out.
- Idle thumb transitions: `transform 0.42s var(--spring-hero), width/height/top 0.34s var(--spring-hero), background-color 0.22s ease-out, box-shadow 0.22s ease-out`. Dragging: width/height/top 0.22s `--spring-hero`, colours/shadow ~0.18–0.2s ease-out — **no transform transition while dragging** (tracks pointer 1:1).
- `:focus-visible` on input draws ring on track.

### 6. Slider

Native range input invisible over custom `.slider__track`, `.slider__fill`, `.slider__handle`. `input` events call `syncSlider(input)` which sets `--slider-ratio` (0–1) on `.slider`; fill is a full-width bar clipped with `clip-path: inset(0 calc((1 - ratio) * 100%) 0 0)`; handle position uses `left: calc(2px + (100% - handleW - 4px) * ratio)`. Handle is a wide pill (38×24); holding expands it into a 50×34 clear glass lens centered with `translate3d`, accent inner glows, same blur/shadows as the switch. Fluid: fill clip-path 0.42s `--spring-hero` (none while dragging); handle left 0.42s `--spring-hero`, shape/top/transform 0.34s (0.22s while dragging); hold detected on `.slider input[type=range]` pointerdown; cancel on pointercancel/lostpointercapture/blur. Keyboard stays native.

### 7. Segmented control

`.seg` pill track (`position: relative`, inline-flex, 2px gap/padding, border, radius pill, subtle fill) with `.seg__indicator` (absolute pill, behind buttons, injected by `syncSegIndicator` or present in markup → `has-indicator` class hides the active button's own fill) and `<button aria-pressed>` children.

- Sync: indicator moves to active button's `offsetLeft`/`offsetWidth`; instant flag adds `.is-instant`, places, reflow, next rAF removes class.
- Fluid: left/width 0.42s `--spring-hero`, top/bottom 0.34s; dragging top/bottom 0.22s only.
- Press/drag lens (`installSegDrag`): pointerdown anywhere on `.seg button` → holding; indicator expands ±6px horizontally / ±2px vertically around active item. Move ≥3px → dragging and container captures pointer; pointer x relative to container interpolated between button centres via `segPillRect` (linearly interpolate left + width; clamp outside ends). Release: nearest centre index; unchanged → clear lens; changed → set `aria-pressed` on all buttons, pulse 300ms with lens geometry, click target (trusted suppression). `pointercancel` restores active rect (current installer has no `lostpointercapture`/`blur` handler; add them in new implementations). Document capture click handler: if suppressed container contains target → prevent/stop; otherwise for trusted fluid clicks on non-active button trigger a 300ms pulse.

### 8. Settings vertical nav

Same mechanics as segmented, vertical: `.settings__nav` with `.settings__nav-indicator` (injected by `syncNavIndicator`), buttons with `.is-active` (indicator has border radius `--radius-lg`, fill-active). Fluid indicator transition top/height 0.42s `--spring-hero`, left/width 0.34s; dragging left/width 0.22s. Lens on hold/drag expands left −6 / width +12 / top −2 / height +4; vertical pointer interpolation uses `segPillRect` on tops/heights; commits by `target.click()` if changed; reset on pointercancel/lostpointercapture/blur.

### 9. Choice cards (skin/colour/agent options)

Containers `.skin-list`, `.color-list`, `.agent-list` (position relative) with `.card-indicator` overlay (border 1px accent + inset ring, radius `--radius-lg`, transparent fill). Option tiles are buttons with `aria-pressed`; `cardItems(container)`/`cardRect` in `seg.ts` resolve them by class selectors (`:scope > .skin-option`, `.color-option > .color-option__pick`, `.agent-choice > .agent-choice__pick`). Fluid: indicator left/top/width/height 0.42s `--spring-hero` (0.22s dragging); holding/dragging/pulsing turns indicator into a clear glass lens (transparent border/bg, backdrop blur 0.6px saturate 1.35 contrast 1.06, white rim, inset light, bottom shade) expanded ±6/±2. Drag across cards captures the container at ≥3px and picks the nearest 2D centre (`nearestCardIndex`); release commits changed card by clicking it; click handler pulses on selecting a new card; reset on pointercancel/lostpointercapture/blur. Selected tile styling: `.has-card-indicator` active skin/color tiles get raised surface + subtle shadow (`.skin-option[aria-pressed="true"]`, `.color-list … [aria-pressed="true"]`); the agent list instead marks its active tile with `.agent-choice.is-default` (subtle fill, transparent border) — check `components.css` before applying one rule to all three.

### 10. Tabs and command palette

- Tabs: pill/rounded tab with spring `.tab-indicator` (FLIP via `placePillFluid`) and `.is-instant` initial placement; active tab raised; close/action `.tab__action` appears on hover/active; drag reorder uses pointer ghost (`.tab-ghost` with `is-picked` scale 1.03 + `ghost-pickup` 0.34s `--spring-hero`), released ghost settles via `settleGhost`; tab labels ellipsis.
- Palette: `<dialog class="palette">` (see Dialogs) with search field, grouped list `.palette__group`, items `.palette__item`, active item `.is-active`; `.palette__indicator` spring highlight (fill-active + inset ring, `transform/width/height` 0.26s `--spring-soft` fluid, `is-instant` for initial placement); palette fusion via `openDialogFusion`/`closeDialogFusion`; footer helper text.

### 11. Tooltip

`.tip` floating pill with `role="tooltip"`, opacity 0 + `translateY(2px) scale(0.97)` when hidden; `is-open` to identity. Fluid: closed `opacity 0.12s ease-in, transform 0.22s var(--spring-close)`; open `opacity 0.16s ease-out, transform 0.34s var(--spring-soft)`. Delay `--delay-tooltip` (700ms), submenu `--delay-submenu` (120ms). Monoloth morphs tooltips out of the hovered control using the menu fusion (`createMenuFusion`/menus), stays above dialogs (`--z-tooltip`), and caps width at `--w-tooltip` (260px); `.tip` has radius `--radius-sm`, surface-overlay background, `--surface-shadow`, 11px type, tight line-height. Current Monoloth `.tip` has no `white-space` rule and wraps within its max-width — if labels must stay single-line, add nowrap + ellipsis deliberately and stabilize the width before showing so it can't flicker between one and two lines when it first opens. Glass/frosted skins restyle via skin tokens; `.is-instant` disables transitions for first placement.

### 12. Checkbox

`.check` wrapper; native `<input type="checkbox">` visually hidden; `.check__box` visual with border/radius `--radius-sm`; `.i` check glyph and `::after` indeterminate dash both stacked in the same grid cell; checked/indeterminate fills accent + accent-contrast glyph; focus-visible ring on box. `.check--label` lays out label text with `user-select: none`.

### 13. Skeletons and PillLoader

**Monoloth's actual skeleton** is `.media__skeleton` (`shell.css`): absolute centered box `min(420px, 70%)` × `min(260px, 55%)`, radius `--radius-sm`, background `var(--fill)`, `overflow: hidden`; `::after` is a `linear-gradient(100deg, transparent, color-mix(in srgb, var(--c-ink) 10%, transparent), transparent)` translated from −100% to +100% via `media-skeleton-sweep 1.4s var(--ease-in-out) infinite` (`transform` only + `will-change: transform`). It is decorative (`aria-hidden` on the loading element); under reduced motion the global duration collapse stops the sweep (there is no separate hide rule in `shell.css`). Monoloth currently has no general `SkeletonBlock`/`SkeletonLine`/`PillLoader` components.

**BitChord origin recipes (for a fuller kit):**
- `SkeletonBlock({ width, height, radius = 4, ... })`: token fill box with `::after` gradient sweep translated from −100%, `transform` only, `will-change: transform`, `aria-hidden`, shimmer hidden under reduced motion.
- `SkeletonLine`: row height exactly equals the real text's line-height; bar ~75% of font size, radius 3px — no layout shift when content lands.
- `PillLoader({ size = 20 })`: three vertical pills (78% tall, 18% wide, radius pill, `currentColor`) running scaleY 0.38↔1 + opacity, 160ms stagger delays; `aria-hidden`; `animation: none` under reduced motion; use for inline "working…" states instead of a generic spinner.

Concrete CSS/keyframes for the origin recipes are in `references/recipes.md`.

### 14. Reveal and ghost settle helpers

- `revealElement(el, { x, y=4, scale, duration, delay, easing })`: WAAPI opacity 0→1 + `translate3d`/optional scale from → none, `fill: 'backwards'`, duration fluid 320ms / legacy 150ms, easing fluid `--spring-soft` (or `--ease-out-panel` when `easing: 'out'`) / legacy `--ease-out`. Tracked per element in WeakMap; cancel previous on re-reveal; clear on finish/cancel; skipped under reduced motion.
- `settleGhost(ghost, target)`: fixed pickup ghost settles toward target (`translate3d(dx,dy,0) scale(0.96)`, opacity 1→0, 240ms `--spring-soft`) or drops 160ms (dy=10), removed on finish/cancel. Pickup animation while dragging: `scale: 1.03` + `ghost-pickup 0.34s var(--spring-hero) backwards`.

## Accessibility summary

| Component | Built-in behaviour |
|---|---|
| Menu | `role="menu"`, `menuitem`/`menuitemradio`, first item focused, arrows wrap skipping disabled, Home/End, typeahead, Esc/Tab close, focus returns to trigger |
| Dialog | native `<dialog>.showModal()`, labelled/described-by, Esc + scrim-pointerdown-only dismiss (pointerdown must start on dialog), `alertdialog` autofocuses default/confirm; BitChord origin adds explicit `aria-modal` + `<form>` Enter submit |
| Select/Font picker | `aria-haspopup="menu"`, `aria-expanded`, `menuitemradio` + check, refocuses trigger after choosing |
| Toasts | `role="status"`; Monoloth stacks (4.5s, per-toast closure timer); BitChord single-slot uses `aria-live="polite"`, 3.2s, id-guarded timer; wrapper click-through |
| Switch / Slider / Checkbox | native input carries state, keyboard and SR; visuals `aria-hidden`; focus ring on visual track/box |
| Segmented / Nav / Choice cards | `aria-pressed` (or `.is-active`) drives look; pointer drag commits via real button click; keyboard buttons still work |
| Tooltip | desktop hover/focus tooltip pattern; above dialogs; no pointer interception |
| Skeleton / PillLoader | `aria-hidden` decorative; shimmer/pulse disabled under reduced motion |
| Everywhere | `:focus-visible` ring, `prefers-reduced-motion` collapse + JS guards, `prefers-reduced-transparency` + `prefers-contrast` token overrides |

## Known limits (honest)

- Origin Dialog has no focus trap and doesn't autofocus by default — add trap/initial focus where needed; Confirm autofocuses confirm.
- Menus close on any outside scroll/resize rather than repositioning; positioning is computed once at mount (fine for menus, not persistent popovers).
- Toasts: BitChord origin is one-at-a-time by design (queueing is the caller's problem); Monoloth stacks toasts in the host and has no action buttons.
- Switches/sliders rely on native input pointer mapping; check touch targets at small sizes.

## Common mistakes

- Animating `left` instead of `transform` + `left: 0` on the switch thumb; letting transform transition while dragging (lag); double-toggling on pointerup because the trailing click still reaches the checkbox; shrinking the lens instantly instead of the 300ms pulse; making the glass thumb a circle instead of a 50×34 pill overhanging a 38×24 resting pill; forgetting `touch-action: none`.
- Menu/dialog: clearing inline styles before cancelling animations; forgetting to restore trigger opacity/transition; firing `onClose` multiple times; applying glass while container is still resizing; not cleaning glass filter/observer.
- Drag lenses: committing when the value didn't change; using pointer coordinates instead of interpolated item centres; forgetting `is-instant` on initial placement; timers not tracked/cancelled.
- State: styling from JS conditional classes instead of `aria-pressed` so visuals/AT diverge.
- Native `<select>` in custom dark UI; toast timers that dismiss a newer toast; decorative loaders exposed to AT.

## References

- `references/recipes.md` — full mechanics: menu fusion/morph, dialog fusion, exact switch geometry/transitions/shadows/event sequences, slider/seg/nav/card lens details, both toast implementations, skeleton/PillLoader CSS, reveal/ghost helpers, inline motion prerequisites, Monoloth source map.
- Related skills: `fluid-motion` (tokens, springs, cleanup rules), `fluid-glass` (backdrop material and refraction), `fluid-system` (tokens/skins/themes), `fluid-taste` (style defaults).
