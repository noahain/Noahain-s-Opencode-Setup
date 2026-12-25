---
name: fluid-taste
description: Use when making visual or interaction judgment calls for a desktop or web UI in the fluid / Monoloth / Apple-Music-inspired design family — reviewing, redesigning, or polishing layout, colour hierarchy, typography, restraint, surface styling, motion feel, and component behaviour, or deciding whether an interface looks intentional versus generic/AI-made. Use for style direction and taste audits. Not for Material/Bootstrap or non-fluid design systems (use unslop/de-vibe for generic anti-slop audits), backend work, copywriting-only tasks, or CSS fluid layout/typography (clamp(), grid).
---

# Fluid Taste

Taste is consistency under constraint. The interfaces this skill encodes feel expensive because a small set of measured, restrained decisions is applied to every surface, state, and transition — not because any single screen is decorated. Copy the values if they fit; copy the discipline always.

Two working reference personalities sit behind this skill:

- **Monoloth (workstation/editor):** dark-first, dense, low-chrome desktop tool. Display grotesk for titles/CTAs (Bricolage Grotesk), sans for UI (Helvetica Neue stack), serif accent (Junicode), monospace for code/meta (JetBrains Mono). Pill controls, hairline borders, 6 skins from flat `solid` through `acrylic`/`aero` to `glass`/`frosted`, 9 colour sets, fluid springs on a legacy baseline.
- **BitChord / Apple-Music-inspired design language:** measured Apple Music "Liquid Glass" web player. DM Sans everywhere, alpha-step label ladder, rationed red key colour, artwork-tinted pages, floating translucent chrome over flat scrolling content, strict 4px spacing and 10–34px type scale.

Pick the personality that fits the product and apply one system end-to-end. Never blend two personalities' tokens, radii, or motion curves in one screen.

## Core principles

1. **Measure, don't guess.** Every value is deliberate and named. A token file is the single source of truth; components consume tokens and never inline literals. If a style needs a value with no token, add the token — don't hardcode it.
2. **One token layer; themes redefine, components never branch.** Colour, type, spacing, radii, motion, and elevation live as tokens. Light/dark, tinted, on-artwork, increased contrast, skins, and custom palettes override tokens — not component CSS. Component styles should not know which theme is active (scoped skin overrides are a last resort for genuinely new materials like aero gloss).
3. **Labels are alpha steps, not greys.** Text hierarchy uses the ink colour at decreasing alpha (`fg-strong → fg → fg-body → fg-muted → fg-faint → fg-disabled`; or `systemPrimary → Quaternary`). The same ladder stays coherent on any background, including artwork-tinted pages where steps are remixed against the tint (`color-mix(in srgb, white 64%, var(--page-tint))`).
4. **Ration the accent.** Accent appears only where it carries meaning: selected/active state, focus ring, primary call-to-action, destructive/emphasis, or an active toggle/indicator. Everything else is neutral. An accent used as decoration stops being a signal.
5. **Content is the colour source when there is imagery.** Detail pages tint themselves with the artwork's dominant colour; artwork casts a blurred copy of itself as a glow rather than a stock drop shadow; placeholders start in the dominant colour. Without imagery, the chosen colour set/skin supplies the atmosphere — don't invent random per-screen accents.
6. **Chrome floats, content doesn't.** Sidebars, headers, pills, menus, dialogs, toasts, and tooltips are translucent/glass overlays above opaque or flat scrolling content. The page/background itself is flat. Glass belongs to floating chrome, not to every card or text block.
7. **Type carries hierarchy.** Keep the size palette small and dense (roughly 10–34px for app UI). Get emphasis from weight (400/500/600/700) and colour alpha more than size jumps. Inside a component use at most three levels: primary title → secondary subtitle → tertiary metadata. Never add a fourth.
8. **Hairlines and small radii.** Dividers are 0.5–1px, not chunky rules. Cards, inputs, rows, and menus use modest radii (5–16px); reserve large radii for their specific roles (26px modals in Monoloth; pill radii ~999px in Monoloth / 1000px and 50% circles in the Apple-inspired scale). Don't mix six arbitrary radii.
9. **Quiet defaults, few soft shadows.** Minimal chrome: thin borders, muted fills, shadows only for real elevation (floating surfaces, dialogs, artwork glow). No shadow soup; no glossy gradients unless the chosen skin is explicitly glossy (e.g. aero).
10. **Motion is physical, sparse, and asymmetric.** Springs for physical things (thumbs, pills, lenses, sheets, artwork); easings for signals (opacity, colour, shadow). Entrances are slower and springy; exits are fast and commit. Hover feedback is 100–250ms; nothing wobbles for attention. Reduced motion is a first-class path, not an afterthought. Details live in `fluid-motion`.
11. **Every interactive control has tactile feedback.** Press scale or lens expansion, clear hover/active/focus states, drag commit with a brief settle pulse, and keyboard parity. The control should feel like it has mass — but settle quickly.
12. **Accessibility is taste.** `:focus-visible` rings in the accent, native semantics (`button`, `input`, `dialog`, `role="menu"`, `aria-pressed`), keyboard navigation matching pointer behaviour, `prefers-reduced-motion`, `prefers-reduced-transparency`, and `prefers-contrast: more` (translucency becomes opaque) are part of the look, not a compliance layer bolted on after.
13. **Be honest about limits.** A missing focus trap, single-slot toasts, a menu that closes on scroll/resize instead of repositioning — state constraints plainly rather than pretending they're features.

## Judgment questions before adding UI

- **Chrome or content?** Does this surface need to float (glass, shadow, blur) or is it content that should stay flat and opaque?
- **Signal or decoration?** Does this use the accent for state/action? If not, neutralise it.
- **What is the one primary action?** Secondary actions should be quiet (borderless/ghost/neutral fill); destructive actions use the red/error family, not the accent.
- **What is the entry/exit relationship?** If a menu/tooltip/dialog comes from a trigger, grow it from that trigger and return to it. If there is no spatial origin, a simple fade/zoom beats a fake bounce.
- **Does it hold on every background?** Check plain, tinted/artwork, light/dark, increased contrast, reduced transparency. Text over glass/artwork uses pure black/white by luminance, not theme greys.
- **What does the pointer do?** Draggable things capture the pointer, have a 3px click deadzone, commit only on change, and suppress the click that follows a drag.
- **What does the keyboard do?** Same destinations as pointer: focus moves into menus/dialogs, arrow/Home/End navigate, Escape closes and restores focus, Tab is handled deliberately.
- **Is any value off-token?** Name the token or explain why a one-off exists.
- **What happens on reduced motion / no transparency?** Does it still render correctly and legibly without blur, springs, or morphs?

## Component taste defaults

Shared defaults are the taste baseline; the two right-hand columns give the real values each reference personality ships. Match whichever system the project already uses — don't mix columns.

| Component | Shared default | Monoloth reference | Apple-inspired / BitChord reference |
|---|---|---|---|
| **Buttons** | Pill or small-radius neutral; quiet border; press scale ~0.97; primary accent fill in modal footers/CTAs; destructive uses error family; disabled stops responding | `.btn` 26px tall, pill radius, 1px `line-default`, 11px medium; `.btn--primary` subtle fill + line-strong; modal foot primary = accent fill + accent-contrast text; press `scale(0.97)` | Height 36px (48px large), radius 1000px, inverted white/black tokens, `title-3` 600, icon + label, min-width ~150px |
| **Icon buttons** | Circular, transparent by default, subtle hover fill, active fill, tooltip carries label | 26px circle (`h-control`), radius pill, press `scale(0.94)`, hover fill-hover → fg | 30–36px circles, translucent white/black fill (`#ffffff0a`/`#0000000f`), 0.75px translucent border |
| **Inputs** | Subtle filled background, thin 1px border; focus strengthens border/background and shows a 2px accent-at-60% ring; faint placeholder | `.field` 26px tall, radius 6px, fill + line-default, focus fill-hover + line-emphasis + focus ring | Search 38px pill, 1px border, page fill, magnifier inset; suggestions heavy glass `blur(60px) saturate(2.2)`, radius 9px; selection key fill white text |
| **Menus/context** | Raised or thick-glass panel; stable icon/check columns; keyboard-first; morphs from trigger; destructive rows error-coloured | 12px panel radius, 4px padding, rows 24px tall (`h-row`), 10px row radius, 12px mono type, hover fill-hover, 1px line-faint group dividers | 16px radius, 6px padding, min item width 185px, rows `min-h-7` (28px), 9px row radius, `body` 13px, quinary hover, 0.5px vibrant dividers |
| **Dialogs** | Scrim + centred card; title, optional description, right-aligned action row; Escape + scrim-click (only when target is scrim) dismiss; focus default/confirm for alertdialog | Native `<dialog>` radius 26px, 680px modal / 560px palette, OK/Cancel order with primary first (`['OK','Cancel']`, defaultIndex 0), native `showModal()`, labelled/described-by, optional `role="alertdialog"` | Card `min(420px, 100vw - 32px)`, radius 14px page fill (or 26px translucent modal), `animate-fade`/`animate-zoom`; Cancel before primary; explicit `aria-modal` + form-mode Enter submit |
| **Toasts** | Surface pill/card, `role="status"`, one clear message, enter soft rise/fade, exit quick | `show(message)`, stacks, 4.5s auto-dismiss, sibling FLIP settle, fixed-pin leave, 260ms fluid / 220ms legacy removal | Single toast, 3.2s, optional action pill, id-guarded timer, `blur(20px) saturate(180%)`, white/10 ring |
| **Switches** | Real checkbox underneath; pill track; white thumb at rest; on = accent/green; press/drag expands thumb into clear glass lens overhanging track; ~300ms settle pulse | 62×28 track, 38×24 thumb, 50×34 lens, accent glows, `is-holding/is-dragging/is-pulsing` | Same geometry; iOS-green inner glows (fixed rgb(50,215,75)) |
| **Sliders** | Native range invisible over custom track/fill/handle; clip-path fill; lens handle while held/dragged | 28px height, 12px track, 38×24 handle → 50×34 lens, accent glows | (not specified in origin docs — follow Monoloth recipe) |
| **Segmented controls** | Single pill track; selected indicator slides/springs and stretches while dragging; one connected control, not loose toggles | Indicator = `--skin-seg-indicator` (`fill-active` 11% ink in every built-in skin except aero, which uses a gradient); drag lens expands ±6px/±2px but keeps its surface fill (no glass blur); 0.42s/0.34s hero | Translucent grey track `#7676801f`/`#7676803d`, opaque selected pill (`#ffffff` / `#636366`), pressed scope buttons `aria-pressed` |
| **Tabs** | Active tab raised/filled; quiet inactive; indicator springs between tabs; action button only on hover/active (except pinned/dirty); ellipsis | Pill/rounded tabs, spring indicator via `placePillFluid`, ghost pickup + settle on drag, mono labels | (not specified in origin docs — follow Monoloth recipe) |
| **Cards/choice tiles** | Subtle surface fill/border; selected = raised surface + accent border/ring, not thick coloured fill; option cards can be dragged as a liquid lens | `.card-indicator` accent border/inset ring; selected skin/color tile raised surface + shadow (agent-list exception: `.agent-choice.is-default` = `--fill-subtle`, transparent border, no shadow); 0.42s hero (0.22s dragging) | Artwork cards: 0.5px inner stroke (four inset shadows), dominant-colour placeholder, hover scrim + platter buttons |
| **Tooltips** | Small glass/raised pill, 700ms open delay, ~120ms submenu delay, morph from trigger, above dialogs | Surface-overlay pill, radius 6px, 11px type, max-width 260px, morph via fusion, `.is-open` opacity/transform transitions (wraps within max-width; add nowrap deliberately if single-line required) | (not specified in origin docs — follow Monoloth recipe) |
| **Skeletons/loaders** | Fill-token blocks with transform-only shimmer sweep; line skeleton matches line-height to avoid shift; pill-bar loader preferred over generic spinner | `.media__skeleton` fill box + `media-skeleton-sweep` 1.4s ease-in-out | `SkeletonBlock`/`SkeletonLine` + shimmer, `PillLoader` 3 bars scaleY .38↔1, 160ms stagger |
| **Icons** | One consistent inline SVG set: fixed viewBox, `currentColor`, sized via tokens; selected = stronger glyph/accent; no emoji/icon fonts | `.i` 15px default (10/13/15/18), stroke 2, round caps/joins; `currentColor` | Filled nav glyphs 24-box rendered 28px + lucide stroke micro-glyphs 13–20px; selected glyph 600-weight + key colour |

## Motion taste (summary)

- Hover/press/colour: 100–250ms `ease-out`; press returns on a spring.
- Panels/drawers: ~300ms panel ease-out.
- Menus/dialogs: open ~500ms `--spring-hero`; close ~300ms `--spring-close` with opacity holding until near the end.
- Toggles/pills/lenses: `--spring-hero` 420ms for position, 340ms for size; 220ms while dragging.
- Content reveals: ~320–560ms `--spring-soft`, small 4–28px offset, 30–100ms stagger, `backwards` fill.
- Never: spring opacity, symmetric slow exits, bounce that gets clipped (so invisible), permanent `will-change`, layout-property loops.
- Full tokens, recipes, and cleanup rules: `fluid-motion`.

## Anti-patterns / red flags

- Purple/rainbow gradient glows, gradient text, glassmorphism on every card, emoji icons, giant drop shadows, decorative blobs.
- Accent colour sprayed across neutral controls; everything shouting at equal visual weight.
- More than three text levels inside one component; uppercase tracked labels everywhere without a display/mono role; mixed font families without a system.
- Hardcoded hex/rgba in component rules; one-off radii and shadows per component; themes implemented by branching in components.
- Slow mirrored closes; hover wobble; spring on colour/opacity; animations without cleanup; WAAPI without a reduced-motion path.
- Native OS-styled `<select>` popups in a custom dark UI (Windows draws them light/system-fonted — build the menu-based select instead).
- Drag controls that miss a 3px deadzone, lag behind the pointer via transform transitions, double-toggle on release, or forget `touch-action: none`.
- Menus that can't be keyboard-driven or don't return focus to their trigger; dialogs without Escape/scrim rules; toasts with timers that dismiss a newer toast; decorative skeletons that aren't `aria-hidden`.
- Copy: vague placeholder verbs, long unpunctuated explanations, inconsistent terminology ("Close" vs "Dismiss" for the same action).

## Working method

**When styling something new:** identify the personality/system already in use → pick the closest existing component/token pattern → compose from tokens and component classes → verify all states (default, hover, active, focus-visible, disabled, loading/empty, dark/light, reduced motion/transparency) → add only the new tokens/patterns actually needed.

**When auditing or redesigning:** in order, fix (1) spacing/alignment and edges, (2) hierarchy/typography levels, (3) colour restraint/token usage, (4) surfaces/skins consistency, (5) motion feel and cleanup, (6) micro-detail (focus rings, truncation, empty/loading/disabled states). Do not restyle a component in isolation from its system; inconsistency is worse than a mediocre-but-consistent style.

**When choosing a direction** (new project or redesign): ask about product personality before imposing values — dense workstation vs expressive media app vs quiet utility — then state the system choice (type families, accent, radii, skins, motion mode) and apply it globally.

## References

- `references/audit.md` — red-flag catalogue, review checklist, and detailed component grammar notes from the design-language and frontend-components sources.
- Implementation sources for values and code: Monoloth `frontend/tokens.css`, `colors.css`, `skins.css`, `components.css`, `shell.css`, `frontend/src/motion.ts`, `liquid-glass.ts`; Monoloth `AGENTS.md` (frontend contracts). Design-language reference: BitChord `design-language.md`, `frontend-components.md`. Values in the table are checked against Monoloth's current token/component files (v3.1+); re-check against the repo when doing pixel-exact work.
