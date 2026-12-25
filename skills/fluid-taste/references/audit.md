# Taste audit checklist

## 1. System and tokens

- [ ] Colours, fonts, spacing, radii, shadows, motion, and z-index all come from named tokens; component CSS contains no raw colour/shadow literals (or each one-off is justified).
- [ ] Theme/appearance variants are expressed as token overrides (attribute, media query, or root class), not component branches.
- [ ] Raw palette → semantic aliases → components is layered cleanly; derived values (text alpha ladder, hover/pressed states, tints, syntax colours) derive from raw values rather than duplicating hex codes.
- [ ] Accent is used only for state, focus, primary action, destructive/emphasis.
- [ ] Native controls get the right `color-scheme` for their theme.

## 2. Layout, spacing, typography

- [ ] Spacing follows the 4px-based scale; padding, gaps, and radii are consistent across sibling components.
- [ ] Text hierarchy in a component has at most three levels (title → subtitle → metadata), achieved with weight and alpha more than size jumps.
- [ ] Single-line labels truncate with ellipsis and have a min-width/`min-w-0` path so they can't push layout.
- [ ] Icon and check columns have fixed widths so labels align between rows.
- [ ] Display/mono/serif/sans roles are consistent; no orphan font choice.
- [ ] Long content respects max-widths, wrapping, and scrollbars (hidden where the design says so, visible where lists need it).

## 3. Surface and material

- [ ] Only floating chrome uses translucency/blur; content surfaces stay opaque/flat.
- [ ] Each glass level is intentional: overlay/menu glass, panel material, pill material; blur radii and saturation are tokenised.
- [ ] Floating surfaces use the shared `--menu-bg`, `--menu-line`, `--surface-shadow`, overlay backdrop hooks so they follow every skin.
- [ ] Shadows are soft, sparse, and tied to elevation tokens; artwork uses radiosity glow instead of generic shadows where applicable.
- [ ] Text over glass/artwork uses pure white/black by luminance or dedicated on-dark tokens, not theme greys.
- [ ] Under `prefers-contrast: more`, translucent surfaces become opaque and filters drop; under `prefers-reduced-transparency`, skins fall back to solid tokens; under forced colours nothing depends on background images alone.

## 4. Motion and interaction

- [ ] Every hover/active/focus/disabled/selected state exists and is visually distinct.
- [ ] Press feedback is quick; releases settle on a spring.
- [ ] Directional surfaces grow from their trigger and close back into it (menus, tooltips, dialogs); non-directional surfaces use simple fade/zoom.
- [ ] Entrances and exits are asymmetric; exits are faster.
- [ ] Springs are only on physical properties (transform/size/position); opacity/colour/shadow use ease curves.
- [ ] Drag controls: 3px deadzone, pointer capture, 1:1 tracking while dragging, commit-only-if-changed, settle pulse, click suppression, cancel/blur reset, `touch-action: none`.
- [ ] Reduced motion: CSS durations collapse and JS paths skip morphs/lenses/loops/flights.
- [ ] No animation leaves behind inline styles, timers, rAF handles, `will-change`, or uncancelled Animations.
- [ ] `prefers-reduced-transparency`/`prefers-contrast` listeners work for JS-applied glass filters and clean up after themselves.

## 5. Accessibility and copy

- [ ] Real interactive elements (`<button>`, `<input>`, `<dialog>`, `<a>`) or complete ARIA roles; state is driven by the attribute (`aria-pressed`, `aria-expanded`, `aria-checked`) and styling follows the attribute.
- [ ] Focus-visible ring uses the accent/60% ring token with offset; icon triggers get a ring that stays inside rounded shapes.
- [ ] Menus: first item focused, arrows wrap skipping disabled, Home/End, typeahead, Escape closes + returns focus, Tab closes.
- [ ] Dialogs: labelled/described-by; Escape + scrim pointerdown only when target is scrim; alertdialog autofocuses confirm. Monoloth uses native `<dialog>.showModal()` and sets `aria-labelledby`, `aria-describedby`, optional `role="alertdialog"` (no explicit `aria-modal` needed/added, no built-in focus trap). BitChord origin additionally sets explicit `aria-modal` and supports `<form>` submit mode with Enter — add those in hosts when adopting that variant.
- [ ] Selects: custom menu-based popup with `aria-haspopup="menu"`, `aria-expanded`, check on selected, focus returns to trigger.
- [ ] Toasts: `role="status"` (`aria-live="polite"` in the single-slot origin design), pointer-events none on wrapper / auto on pill. Monoloth stacks toasts with a per-toast closure timer (4.5s, no replace-current logic); BitChord's single-slot store guards stale timers by toast id (3.2s) — pick the guard that matches the queue model.
- [ ] Switches/sliders keep native inputs underneath for keyboard and screen readers; visual layers `aria-hidden`.
- [ ] Decorative skeletons/loaders are `aria-hidden`; reduced motion hides/freezes them.
- [ ] Labels are plain verbs/nouns, consistent across UI; destructive action names the outcome ("Delete workspace", not "OK"); empty/loading/error states explain the next step.

## 6. Heavy-reference notes (Apple-inspired design language)

- **Label ladder:** primary `#000000e0` / `#ffffffeb`; secondary `#0000008f` / `#ffffffa3`; tertiary `#0000007a` / `#ffffff66`; quaternary `#0000001a` / `#ffffff1a`; quinary `#0000000d` / `#ffffff0d`; on-dark primary/secondary/tertiary `#ffffffeb` / `#ffffffa3` / `#ffffff66`.
- **Key colour (Apple-inspired):** light `#d60017`, dark `#fa586a`; rollover `#a20000` / `#ff5f7a`; pressed `#bb0000` / `#ff4661`; filled `#d60017` / `#fa233b`; selection `#d60017` / `#c11b2e`; focus ring key at 60% alpha.
- **Glass material:** light `#f5f5f78c`, dark `#26262899`; shadow `#0000001a` / `#00000033`; backdrop filter `saturate(220%) blur(16px)`; 0.5px inner stroke.
- **Context menu:** `saturate(2.2) blur(32px)` over menu material token, 0.5px vibrant divider border, radius 16px, 6px padding, shadow inset top highlight + `0 12px 40px`.
- **Type scale (DM Sans):** header-emphasized 700 34/40; large-title 400/700 26/32; title-1 700 22/26; title-2 400/700 17/22; title-3 400/600 15/20; body 400/600/700 13/16; callout 400/500/600 12/15; subhead-emphasized 600 11/14; caption-2 500 10/13; footnote 400 11/14.
- **Spacing/layout:** 4px unit; page gutter 25px (<1000px) / 40px (≥1000px); sidebar 260px ≥767px, 33.884vw at 484–767px, hidden <484px with 52px glass top bar; floating player pill 56px tall, 20px above bottom; side panel 300px fixed right overlays content; breakpoints 484 / 767 / 1000 / 1260 / 1580 / 1940px.
- **Artwork tint:** extract dominant colour + luminance verdict → set `--page-tint` and `data-tint="dark|light"` → color-mix ladder (`#ffffff 64%` / `40%`, `#000000 60%` / `40%`) → shelf backgrounds blend with tint → artist pages tint icons only → artwork glow `blur(20px) saturate(2) opacity .3 scale(.88)`.
- **Reduced/contrast:** `prefers-contrast: more` makes glass opaque (`#f2f2f2` / `#0e0e0e`), removes glass backdrop filter, deepens label alphas and dividers.

## 7. Monoloth-specific current notes

- `tokens.css` holds semantic aliases + skin hooks + type/space/radius/sizing/motion/layers. Literal palette values live in `colors.css`; materials in `skins.css`; fluid motion tokens & `[data-motion="fluid"]` remap in `tokens.css`.
- Skins: `solid`, `transparent`, `acrylic`, `aero`, `glass`, `frosted` — set on `document.documentElement` (`data-skin`), alongside `data-colors` and `data-motion`.
- `components.css` opens with the aspirational rule: *Every value here is a var(). No literals. If a style needs a value that has no token, add the token — do not inline it.* In practice the fluid-motion blocks still contain literal durations and rgb() glass shadows; treat the header as the direction of travel and tokenize new values.
- Floating surfaces read `--menu-bg`, `--menu-line`, `--surface-shadow`, `--skin-overlay-backdrop` so every skin (including extension themes/surfaces) stays consistent.
- `DESIGN.md` and `CLAUDE.md` in the Monoloth repo predate v3.1 (v2/v3.0 era); treat `AGENTS.md`, `tokens.css`, `colors.css`, `skins.css`, and `CHANGELOG.md` v3.1+ as current truth.
