# Token reference

## Contents

- [Built-in colour sets](#built-in-colour-sets-colorscss)
- [Semantic aliases](#semantic-aliases-tokenscss)
- [Skin hooks](#skin-hooks-tokenscss-defaults--overridden-in-skinscss)
- [Complete skin token blocks](#complete-skin-token-blocks-copyable-from-skinscss)
- [Accessibility blocks](#accessibility-blocks-skinscss--componentscss)
- [Type, space, radius, sizing, layers, motion](#type-space-radius-sizing-layers-motion-tokenscss)
- [Motion tokens (verbatim)](#motion-tokens-verbatim)
- [Theme runtime](#theme-runtime-themets)
- [File map](#file-map)

## Built-in colour sets (`colors.css`)

Every set declares `color-scheme: dark` and these raw tokens. Derived values are shared and only built-in sets may override them afterwards.

| Set | ink | canvas | pane | raised | overlay | sunken | accent | green | red | warning | blue | accent contrast | shadow / backdrop |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `graphite` (default) | `#ffffff` | `#1b1a19` | `#202020` | `#262626` | `#353535` | `#141414` | `#746e87` | `#8ca38e` | `#b57a7a` | `#c2a06e` | `#7e93ad` | `#f4f4f3` | `rgb(0 0 0/.50)` / `rgb(0 0 0/.58)` |
| `clay` | `#f5f4ee` | `#262624` | `#2b2b28` | `#30302e` | `#3a3a36` | `#1f1f1d` | `#d97757` | `#8fae8b` | `#d67a6b` | `#d6a55f` | `#86a2bd` | `#141414` | `.50` / `.58` |
| `cupertino` | `#e6e6ea` | `#1e1e22` | `#232327` | `#2a2a2f` | `#323237` | `#161619` | `#0a84ff` | `#30d158` | `#ff453a` | `#ff9f0a` | `#64d2ff` | `#141414` | `.50` / `.58` |
| `dragon` | `#c5c9c5` | `#181616` | `#1d1c19` | `#282727` | `#393836` | `#0d0c0c` | `#8ba4b0` | `#87a987` | `#c4746e` | `#c4b28a` | `#7fb4ca` | `#141414` | `.50` / `.58` |
| `nightfall` | `#c0caf5` | `#1a1b26` | `#1f2335` | `#24283b` | `#292e42` | `#16161e` | `#7aa2f7` | `#9ece6a` | `#f7768e` | `#e0af68` | `#7dcfff` | `#141414` | `.50` / `.58` |
| `fjord` | `#e5e9f0` | `#2e3440` | `#343b47` | `#3b4252` | `#434c5e` | `#242933` | `#88c0d0` | `#a3be8c` | `#bf616a` | `#ebcb8b` | `#81a1c1` | `#141414` | `.50` / `.58` |
| `kiln` | `#ebdbb2` | `#282828` | `#32302f` | `#3c3836` | `#504945` | `#1d2021` | `#fe8019` | `#b8bb26` | `#fb4934` | `#fabd2f` | `#83a598` | `#141414` | `.50` / `.58` |
| `harbor` | `#d3e0e4` | `#162025` | `#1b272d` | `#213036` | `#2a3a41` | `#10171a` | `#6aa9ad` | `#93b98f` | `#c9807e` | `#cfa96a` | `#7f9fc4` | `#141414` | `.50` / `.58` |
| `espresso` | `#efe4d2` | `#000000` | `#0b0907` | `#14100c` | `#1c1712` | `#000000` | `#c99a6a` | `#96b38a` | `#c98276` | `#d9b26f` | `#8aa7bf` | `#141414` | `.50` / `.58` |

Graphite curated exact accent states (scoped to `[data-colors="graphite"], :root:not([data-colors])`, never leaking into custom sets):

```css
--c-accent-hover: #857fa0; --c-accent-pressed: #615b73; --c-accent-text: #9a94b4;
--c-accent-green-hover: #9cb49e; --c-accent-green-pressed: #76907a;
--c-accent-red-hover: #c48c8c; --c-accent-red-pressed: #9b6363;
--c-accent-warning-hover: #d1b083; --c-accent-warning-pressed: #a8875a;
--c-accent-blue-hover: #91a6bf; --c-accent-blue-pressed: #6a7f99;
--c-accent-cyan: #7fa3a3; --c-accent-purple: var(--c-accent);
```

Derived shared formulas (`:root` in `colors.css`):

```css
--c-fg-strong: var(--c-ink);
--c-fg: color-mix(in srgb, var(--c-ink) 92%, transparent);
--c-fg-body: color-mix(in srgb, var(--c-ink) 64%, transparent);
--c-fg-muted: color-mix(in srgb, var(--c-ink) 48%, transparent);
--c-fg-faint: color-mix(in srgb, var(--c-ink) 40%, transparent);
--c-fg-disabled: color-mix(in srgb, var(--c-ink) 20%, transparent);
--c-fill-subtle: color-mix(in srgb, var(--c-ink) 3%, transparent);
--c-fill: ... 5%; --c-fill-hover: ... 8%; --c-fill-active: ... 11%;
--c-line-faint: ... 5%; --c-line-subtle: ... 7%; --c-line-default: ... 10%;
--c-line-strong: ... 15%; --c-line-emphasis: ... 22%;
--c-tint-accent: color-mix(in srgb, var(--c-accent) 16%, transparent);
--c-tint-green: color-mix(in srgb, var(--c-accent-green) 16%, transparent);
--c-tint-red: color-mix(in srgb, var(--c-accent-red) 16%, transparent);
--c-tint-warning: color-mix(in srgb, var(--c-accent-warning) 16%, transparent);
--c-tint-blue: color-mix(in srgb, var(--c-accent-blue) 16%, transparent);
--c-accent-hover: color-mix(in srgb, var(--c-accent) 85%, var(--c-ink));
--c-accent-pressed: color-mix(in srgb, var(--c-accent) 85%, black);
--c-accent-text: color-mix(in srgb, var(--c-accent) 70%, var(--c-ink));
/* green/red/warning/blue: same hover/pressed formulas (85% ink, 85% black) */
--c-accent-purple: var(--c-accent);
--c-accent-cyan: color-mix(in srgb, var(--c-accent-blue) 60%, var(--c-accent-green));
--file-react: #61dafb; --file-rust: #ce7a4f; --file-sass: #cd6799; --file-md: #519aba; --file-json: #f4c542;
```

## Semantic aliases (`tokens.css`)

- Surfaces: `--surface-canvas/pane/raised/overlay/sunken` → `--c-*`.
- Fills: `--fill-subtle/fill/fill-hover/fill-active` → `--c-fill*`.
- Lines: `--line-faint/subtle/default/strong/emphasis` → `--c-line*`.
- Text: `--fg-strong/fg/fg-body/fg-muted/fg-faint/fg-disabled` → `--c-fg*`.
- Accents: `--accent`, `--accent-hover`, `--accent-pressed`, `--accent-text`, `--accent-contrast`, `--tint-accent`; same family for `--accent-green/red/warning/blue` (`-hover`, `-pressed`, `--tint-*`, `*-contrast: var(--c-canvas)`); `--accent-cyan`, `--accent-purple`.
- Syntax: `--syntax-keyword` purple 72% + fg-strong; function blue; type cyan; string green; number warning; tag red; comment fg-body 85%.
- Focus: `--focus-ring: color-mix(in srgb, var(--c-accent) 60%, transparent)`, `--focus-ring-offset: 1px`.
- Chrome/floating: `--chrome-bg: var(--surface-canvas)`, `--chrome-line: var(--line-subtle)`, `--sidebar-bg: var(--chrome-bg)`, `--stage-bg: var(--chrome-bg)`, `--trail-bg: transparent`, `--surface-bg: var(--surface-overlay)`, `--surface-line: var(--line-default)`, `--surface-shadow: 0 16px 40px var(--c-shadow-color)`, `--backdrop-bg: var(--c-backdrop)`, `--blur-overlay: 16px`, `--menu-bg: var(--surface-overlay)`, `--menu-line: var(--line-default)`.
- Diameter/icon sizes: `--dot 4px`, `--icon-xs 10px`, `--icon-sm 13px`, `--icon-md 15px`, `--icon-lg 18px`.

## Skin hooks (`tokens.css` defaults → overridden in `skins.css`)

Defaults in `:root`: `--skin-window-backdrop: none`, `--skin-overlay-backdrop: none`, `--skin-chrome-sheen: none`, `--skin-chrome-texture: none`, `--skin-panel-sheen: none`, `--skin-overlay-sheen: none`, `--skin-texture: none`, `--skin-edge: transparent`, `--skin-highlight: transparent`, `--skin-specular: transparent`, `--skin-glow: transparent`, `--skin-panel-shadow: none`, `--skin-chrome-shadow: none`, `--skin-text-halo: none`, `--skin-button-sheen: none`, `--skin-button-streak: none`, `--skin-button-glow: none`, `--skin-window-controls-bg: transparent`, `--skin-window-controls-border: transparent`, `--skin-window-controls-shadow: none`, `--skin-tab-indicator: var(--fill-active)`, `--skin-seg-indicator: var(--fill-active)`, `--skin-dialog-bg: var(--surface-bg)`, `--skin-dialog-border: var(--surface-line)`, `--swatch-backdrop: linear-gradient(135deg, var(--surface-raised), var(--surface-canvas))`.

Skin-defined extras: `--skin-liquid-tint` (glass/frosted). `--skin-preview-bg` is an optional preview-container hook used by the picker swatches (`.skin-option__swatch`) — when unset, swatches fall back to `--swatch-backdrop` (the light/dark preview gradient).

Where hooks are consumed: `.app` uses `--skin-texture` + `--skin-window-backdrop`; `.sidebar__lead`, `.group__bar` use chrome texture/sheen; `.group__host` panel sheen/shadow; `.ws-menu, .new-menu, .toast, .tip` overlay backdrop + overlay sheen; `dialog.modal, dialog.palette` overlay sheen (+ glass/frosted backdrop-filter + specular/shadow); `.tab-indicator` `--skin-tab-indicator`; `.seg__indicator` `--skin-seg-indicator`; dialog border/bg via `--skin-dialog-border/--skin-dialog-bg`. Scoped skin rules exist for aero (window controls, primary button gloss, browser card, menus/dialogs, settings/palette/search borders, text halo, active tab/segment ink inversion) and glass/frosted (menu/dialog/toast/tip specular shadows, nested `.font-menu` opacity, scrim). `[data-skin]` blocks also override: `--surface-canvas/pane/raised/overlay/bg`, `--menu-bg`, `--surface-line/menu-line`, `--sidebar-bg`, `--stage-bg`, `--surface-shadow`, `--chrome-bg`, `--backdrop-bg`, `--blur-overlay`, `--skin-dialog-*`, tab/seg indicators.

### Complete skin token blocks (copyable from `skins.css`)

**solid** (everything off; indicators use `--fill-active`):

```css
[data-skin="solid"] {
  --skin-window-backdrop: none; --skin-overlay-backdrop: none;
  --skin-chrome-sheen: none; --skin-chrome-texture: none; --skin-panel-sheen: none;
  --skin-overlay-sheen: none; --skin-texture: none;
  --skin-edge: transparent; --skin-highlight: transparent; --skin-glow: transparent;
  --skin-panel-shadow: none; --skin-chrome-shadow: none; --skin-text-halo: none;
  --skin-button-sheen: none; --skin-button-streak: none; --skin-button-glow: none;
  --skin-window-controls-bg: transparent; --skin-window-controls-border: transparent;
  --skin-window-controls-shadow: none;
  --skin-tab-indicator: var(--fill-active); --skin-seg-indicator: var(--fill-active);
}
```

**transparent**:

```css
[data-skin="transparent"] {
  --surface-canvas: transparent; --chrome-bg: transparent;
  --sidebar-bg: color-mix(in srgb, var(--c-canvas) 62%, transparent);
  --stage-bg: var(--sidebar-bg);
  --surface-pane: color-mix(in srgb, var(--c-pane) 68%, transparent);
  --surface-raised: color-mix(in srgb, var(--c-raised) 68%, transparent);
  --surface-overlay: color-mix(in srgb, var(--c-overlay) 94%, transparent);
  --surface-bg: color-mix(in srgb, var(--c-overlay) 95%, transparent);
  --menu-bg: color-mix(in srgb, var(--c-overlay) 95%, transparent);
  --surface-line: var(--skin-edge); --menu-line: var(--skin-edge);
  --skin-window-backdrop: none; --skin-overlay-backdrop: none;
  --skin-chrome-sheen: none; --skin-chrome-texture: none; --skin-panel-sheen: none;
  --skin-overlay-sheen: none; --skin-texture: none;
  --skin-edge: color-mix(in srgb, var(--c-ink) 8%, transparent);
  --skin-highlight: transparent; --skin-glow: transparent;
  --skin-panel-shadow: none; --skin-chrome-shadow: none; --skin-text-halo: none;
  --skin-button-sheen: none; --skin-button-streak: none; --skin-button-glow: none;
  --skin-window-controls-bg: transparent; --skin-window-controls-border: transparent;
  --skin-window-controls-shadow: none;
  --skin-tab-indicator: var(--fill-active); --skin-seg-indicator: var(--fill-active);
}
```

**acrylic** (mica-style wallpaper tint, soft blur, grain):

```css
[data-skin="acrylic"] {
  --surface-canvas: color-mix(in srgb, var(--c-canvas) 12%, transparent);
  --chrome-bg: transparent;
  --sidebar-bg: color-mix(in srgb, var(--c-canvas) 62%, transparent);
  --stage-bg: var(--sidebar-bg);
  --surface-pane: color-mix(in srgb, var(--c-pane) 65%, transparent);
  --surface-raised: color-mix(in srgb, var(--c-raised) 72%, transparent);
  --surface-overlay: color-mix(in srgb, var(--c-overlay) 96%, transparent);
  --surface-bg: color-mix(in srgb, var(--c-overlay) 97%, transparent);
  --menu-bg: color-mix(in srgb, var(--c-overlay) 97%, transparent);
  --surface-line: var(--skin-edge); --menu-line: var(--skin-edge);
  --surface-shadow: 0 25px 58px rgb(0 0 0 / 0.35), 0 0 16px rgb(0 0 0 / 0.22);
  --skin-window-backdrop: blur(34px) saturate(1.1);
  --skin-overlay-backdrop: blur(24px) saturate(1.1);
  --skin-chrome-sheen: none; --skin-chrome-texture: none; --skin-panel-sheen: none;
  --skin-overlay-sheen: linear-gradient(to bottom,
    color-mix(in srgb, var(--c-ink) 4%, transparent), transparent 35%);
  --skin-texture: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.035'/%3E%3C/svg%3E");
  --skin-edge: color-mix(in srgb, var(--c-ink) 9%, transparent);
  --skin-highlight: color-mix(in srgb, var(--c-ink) 12%, transparent);
  --skin-glow: transparent;
  --skin-panel-shadow: 0 8px 24px rgb(0 0 0 / 0.18);
  --skin-chrome-shadow: none; --skin-text-halo: none;
  --skin-button-sheen: none; --skin-button-streak: none; --skin-button-glow: none;
  --skin-window-controls-bg: transparent; --skin-window-controls-border: transparent;
  --skin-window-controls-shadow: none;
  --skin-tab-indicator: var(--fill-active); --skin-seg-indicator: var(--fill-active);
}
```

**aero** (vista glass — vivid accent-derived HSL surfaces, gloss, streaks, capsule controls):

```css
[data-skin="aero"] {
  --w-trail: 216px;
  --surface-canvas: hsl(from var(--c-accent) h calc(s * 1.4) calc(l * 0.8) / 0.12);
  --chrome-bg: transparent;
  --sidebar-bg: hsl(from var(--c-accent) h calc(s * 1.6) calc(l * 1.15) / 0.58);
  --stage-bg: var(--sidebar-bg);
  --surface-pane: color-mix(in srgb, var(--c-pane) 70%, transparent);
  --surface-raised: color-mix(in srgb, var(--c-raised) 76%, transparent);
  --surface-overlay: hsl(from var(--c-accent) h calc(s * 1.6) calc(l * 0.74) / 0.9);
  --surface-bg: hsl(from var(--c-accent) h calc(s * 1.6) calc(l * 0.68) / 0.94);
  --menu-bg: hsl(from var(--c-accent) h calc(s * 1.7) calc(l * 0.7) / 0.9);
  --surface-line: hsl(from var(--c-accent) h calc(s * 1.2) 80% / 0.24);
  --menu-line: hsl(from var(--c-accent) h calc(s * 1.2) 80% / 0.34);
  --surface-shadow: 0 18px 44px rgb(0 0 0 / 0.42), 0 0 26px var(--skin-glow);
  --skin-dialog-bg: hsl(from var(--c-accent) h calc(s * 1.7) calc(l * 0.64) / 0.95);
  --skin-dialog-border: hsl(from var(--c-accent) h calc(s * 1.2) 78% / 0.38);
  --backdrop-bg: hsl(from var(--c-accent) h calc(s * 2) 14% / 0.55);
  --blur-overlay: 8px;
  --skin-window-backdrop: blur(18px) saturate(1.9);
  --skin-overlay-backdrop: blur(18px) saturate(1.9);
  --skin-chrome-sheen:
    linear-gradient(104deg, transparent 26%,
      hsl(from var(--c-accent) h calc(s * 0.8) 88% / 0.12) 42%,
      hsl(from var(--c-accent) h calc(s * 0.8) 86% / 0.02) 50%, transparent 64%),
    linear-gradient(to bottom,
      hsl(from var(--c-accent) h calc(s * 0.8) 90% / 0.2),
      hsl(from var(--c-accent) h calc(s * 0.8) 82% / 0.06) 46%, transparent 62%),
    linear-gradient(to bottom,
      color-mix(in srgb, white 5%, transparent), color-mix(in srgb, black 12%, transparent));
  --skin-chrome-texture: repeating-linear-gradient(108deg,
    color-mix(in srgb, white 4%, transparent) 0 1px, transparent 1px 5px);
  --skin-panel-sheen: linear-gradient(to bottom,
    color-mix(in srgb, white 6%, transparent), transparent 40%);
  --skin-overlay-sheen: linear-gradient(to bottom,
    color-mix(in srgb, white 14%, transparent), transparent 42%);
  --skin-texture: none;
  --skin-edge: hsl(from var(--c-accent) h calc(s * 1.2) 14% / 0.5);
  --skin-highlight: color-mix(in srgb, white 92%, transparent);
  --skin-glow: hsl(from var(--c-accent) h calc(s * 1.6) 52% / 0.18);
  --skin-panel-shadow:
    inset 0 0 0 1px var(--skin-highlight),
    inset 0 0 26px color-mix(in srgb, white 10%, transparent),
    0 8px 24px rgb(0 0 0 / 0.22);
  --skin-chrome-shadow: none;
  --skin-text-halo:
    0 1px 1px hsl(from var(--c-accent) h 45% 12% / 0.45),
    0 0 4px hsl(from var(--c-accent) h 45% 12% / 0.28);
  --skin-button-sheen: linear-gradient(to bottom,
    color-mix(in srgb, white 62%, transparent), color-mix(in srgb, white 8%, transparent));
  --skin-button-streak: linear-gradient(120deg, transparent 30%,
    color-mix(in srgb, white 30%, transparent) 45%,
    color-mix(in srgb, white 4%, transparent) 55%, transparent 70%);
  --skin-button-glow: radial-gradient(farthest-corner at bottom center,
    color-mix(in srgb, white 55%, transparent), transparent);
  --skin-window-controls-bg: linear-gradient(to bottom,
    color-mix(in srgb, white 58%, transparent),
    color-mix(in srgb, white 24%, transparent) 46%,
    color-mix(in srgb, black 10%, transparent) 50%,
    color-mix(in srgb, black 10%, transparent) 78%,
    color-mix(in srgb, white 42%, transparent));
  --skin-window-controls-border: color-mix(in srgb, black 35%, transparent);
  --skin-window-controls-shadow:
    inset 0 1px 0 color-mix(in srgb, white 90%, transparent),
    inset 1px 0 0 color-mix(in srgb, white 60%, transparent),
    inset -1px 0 0 color-mix(in srgb, white 60%, transparent);
  --skin-tab-indicator:
    linear-gradient(to bottom, color-mix(in srgb, white 55%, transparent), transparent 48%),
    linear-gradient(to bottom,
      hsl(from var(--c-accent) h calc(s * 1.4) 97% / 0.9),
      hsl(from var(--c-accent) h calc(s * 1.4) 89% / 0.9));
  --skin-seg-indicator:
    linear-gradient(to bottom, color-mix(in srgb, white 50%, transparent), transparent 48%),
    hsl(from var(--c-accent) h calc(s * 1.4) 93% / 0.88);
}
```

Aero's scoped component rules (glossy window controls, primary-button bevels, browser card, menu/dialog/search borders, text halo application, active tab/segment ink inversion) remain in `skins.css` (`[data-skin="aero"] ...` selectors) — copy them from there when porting aero outside Monoloth.

**glass / frosted**:

```css
[data-skin="glass"], [data-skin="frosted"] {
  --surface-canvas: transparent; --chrome-bg: transparent;
  --sidebar-bg: var(--skin-liquid-tint); --stage-bg: var(--skin-liquid-tint);
  --surface-pane: color-mix(in srgb, var(--c-pane) 55%, transparent);
  --surface-raised: color-mix(in srgb, var(--c-raised) 52%, transparent);
  --skin-liquid-tint: color-mix(in srgb, var(--c-ink) 6%, transparent);
  --surface-overlay: var(--skin-liquid-tint);
  --surface-bg: var(--skin-liquid-tint);
  --menu-bg: var(--skin-liquid-tint);
  --surface-line: var(--line-default); --menu-line: var(--line-default);
  --surface-shadow: 0 4px 14px rgb(0 0 0 / 0.2);
  --backdrop-bg: rgb(0 0 0 / 0.4);
  --skin-dialog-bg: var(--skin-liquid-tint); --skin-dialog-border: var(--line-default);
  --skin-window-backdrop: blur(20px) saturate(1.7);
  --skin-overlay-backdrop: blur(4px) saturate(170%) brightness(1.04);
  --skin-chrome-sheen: none; --skin-chrome-texture: none; --skin-panel-sheen: none;
  --skin-overlay-sheen:
    radial-gradient(120% 70% at 50% -20%,
      color-mix(in srgb, white 6%, transparent), transparent 60%),
    linear-gradient(to bottom,
      color-mix(in srgb, white 7%, transparent),
      color-mix(in srgb, white 1%, transparent) 45%, transparent);
  --skin-specular:
    inset 0 0.5px 0 color-mix(in srgb, white 45%, transparent),
    inset 0 -0.5px 0 color-mix(in srgb, black 5%, transparent);
  --skin-texture: none; --skin-edge: transparent; --skin-highlight: transparent;
  --skin-glow: transparent; --skin-panel-shadow: none; --skin-chrome-shadow: none;
  --skin-text-halo: none; --skin-button-sheen: none; --skin-button-streak: none;
  --skin-button-glow: none; --skin-window-controls-bg: transparent;
  --skin-window-controls-border: transparent; --skin-window-controls-shadow: none;
  --skin-tab-indicator: var(--fill-active); --skin-seg-indicator: var(--fill-active);
}
[data-skin="frosted"] {
  --skin-window-backdrop: blur(51px) saturate(1.7);
  --skin-overlay-backdrop: blur(24px) saturate(170%) brightness(1.04);
}
```

## Accessibility blocks (`skins.css` + `components.css`)

```css
@media (prefers-contrast: more) {
  [data-skin="glass"], [data-skin="frosted"] {
    --skin-window-backdrop: none; --skin-overlay-backdrop: none; --skin-specular: transparent;
    --skin-overlay-sheen: none; --menu-bg: var(--c-overlay); --surface-overlay: var(--c-overlay);
    --surface-bg: var(--c-overlay); --skin-dialog-bg: var(--c-overlay);
  }
  [data-skin="glass"] .tip, [data-skin="glass"] .browser__card,
  [data-skin="frosted"] .tip, [data-skin="frosted"] .browser__card { backdrop-filter: none; }
}

@media (prefers-reduced-transparency: reduce) {
  [data-skin] {
    --surface-canvas: var(--c-canvas); --surface-pane: var(--c-pane); --surface-raised: var(--c-raised);
    --surface-overlay: var(--c-overlay); --surface-bg: var(--c-overlay); --menu-bg: var(--c-overlay);
    --skin-dialog-bg: var(--c-overlay); --skin-dialog-border: var(--line-default);
    --sidebar-bg: var(--c-canvas); --stage-bg: var(--c-canvas);
    --surface-line: var(--line-default); --menu-line: var(--line-default);
    --fill: var(--c-fill); --fill-hover: var(--c-fill-hover); --fill-active: var(--c-fill-active);
    --skin-window-backdrop: none; --skin-overlay-backdrop: none; --skin-chrome-sheen: none;
    --skin-chrome-texture: none; --skin-panel-sheen: none; --skin-overlay-sheen: none;
    --skin-texture: none; --skin-panel-shadow: none; --skin-chrome-shadow: none; --skin-specular: transparent;
  }
  dialog::backdrop, [data-skin="glass"] .tip, [data-skin="glass"] .browser__card,
  [data-skin="frosted"] .tip, [data-skin="frosted"] .browser__card { backdrop-filter: none; }
}
```

Reduced-motion global collapse in `components.css`: `*, *::before, *::after, dialog::backdrop { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }` plus `.update-toast-progress-fill.indeterminate { animation: none; }`.

## Type, space, radius, sizing, layers, motion (`tokens.css`)

See the SKILL.md quick reference for values; full definitions:

- Fonts: display `'Bricolage Grotesk', 'Helvetica Neue', 'TeX Gyre Heros', Helvetica, Arial, sans-serif`; sans `'Helvetica Neue', 'TeX Gyre Heros', Helvetica, Arial, sans-serif`; serif `'Junicode', Georgia, serif`; mono `'JetBrains Mono', monospace`.
- Weights: regular 400, medium 500, semibold 600, bold 700. Sizes: 2xs .5625rem, xs .625rem, sm .6875rem, md .75rem, lg .8125rem, xl .9375rem, display 4rem. Line heights tight 1.2 / body 1.55. Tracking wide .01em / wider .02em / brand .06em.
- Space: xs .25rem, sm .5rem, md .75rem, lg 1rem, xl 1.25rem, 2xl 1.5rem, 3xl 2rem, gap-tooltip 6px, offset-palette 12vh.
- Radius: sm 6px, md 10px, lg 16px, xl 26px, menu 12px, pill 999px.
- Sizing: h-titlebar 34, h-control 26, h-control-lg 32, h-search 38, h-row 24, h-sidebar-head 30, h-seg-item 24, indent 12, w-tab-max 190, w-tab-min 88, w-sash 12, w-chip-max 220, w-hex 4.5em, h-chip 16, h-rule 14, w-sidebar 264, w-switch 62, h-switch 28, w-knob 38, h-knob 24, w-knob-glass 50, h-knob-glass 34, w-knob-travel 20, h-slider 28, h-slider-track 12, w-slider-handle 38, h-slider-handle 24, w-slider-lens 50, h-slider-lens 34, w-tab-action 14, w-gutter 34, w-menu 268, w-menu-sm 200, w-font-picker 190, w-font-menu 248, h-font-menu 360, w-whats-new 520, w-modal 680, w-palette 560, w-tooltip 260, w-toast 320, w-trail 197, w-preview 420, h-chart 120, w-caret 7, w-scrollbar 8, dot 4, icon-xs 10, icon-sm 13, icon-md 15, icon-lg 18.
- Layers: sticky 100, chrome 200, overlay 1000, modal 2000, tooltip 3000.
- Motion: legacy `--dur-fast 100ms`, `--dur 150ms`, `--dur-popover 120ms`, `--dur-slow 250ms`, `--dur-layout 180ms`, `--dur-structural 160ms`, `--dur-overlay 160ms`, `--dur-exit 100ms`, `--delay-tooltip 700ms`, `--delay-submenu 120ms`, `--dur-caret 1.1s`; eases `--ease`, `--ease-out`, `--ease-in-out`, `--ease-spring`; `--lift-popover -4px`; fluid springs `--spring-hero`, `--spring-soft`, `--spring-close`; `--ease-out-panel cubic-bezier(0.215, 0.61, 0.355, 1)`; `--duration-panel 0.3s`; `[data-motion="fluid"]` remap block. Verbatim values are in the next section (and expanded with generators/recipes in the `fluid-motion` skill).

## Motion tokens (verbatim)

```css
:root {
  --dur-fast: 100ms; --dur: 150ms; --dur-popover: 120ms; --dur-slow: 250ms;
  --dur-layout: 180ms; --dur-structural: 160ms; --dur-overlay: 160ms; --dur-exit: 100ms;
  --delay-tooltip: 700ms; --delay-submenu: 120ms; --dur-caret: 1.1s;
  --ease: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --lift-popover: -4px;

  --spring-hero: linear(0, 0.0111, 0.0407, 0.0844, 0.1382, 0.1988, 0.2634, 0.3297, 0.3961, 0.4611, 0.5236, 0.5828, 0.6381, 0.6893, 0.7361, 0.7785, 0.8165, 0.8502, 0.8799, 0.9057, 0.928, 0.9471, 0.9632, 0.9766, 0.9877, 0.9966, 1.0037, 1.0092, 1.0133, 1.0162, 1.0182, 1.0194, 1.0199, 1.0199, 1.0194, 1.0186, 1.0177, 1.0165, 1.0152, 1.0139, 1.0126, 1.0113, 1.01, 1.0088, 1.0077, 1.0066, 1.0056, 1.0048, 1.004, 1.0033, 1.0026, 1.0021, 1.0016, 1.0012, 1.0009, 1.0006, 1.0003, 1.0001, 1, 0.9999, 1);
  --spring-soft: linear(0, 0.0085, 0.0314, 0.0656, 0.108, 0.1564, 0.2088, 0.2634, 0.319, 0.3744, 0.4287, 0.4814, 0.5318, 0.5796, 0.6246, 0.6666, 0.7054, 0.7412, 0.774, 0.8038, 0.8307, 0.8549, 0.8766, 0.8959, 0.9129, 0.928, 0.9411, 0.9525, 0.9624, 0.9709, 0.9782, 0.9843, 0.9894, 0.9937, 0.9972, 1, 1.0023, 1.004, 1.0054, 1.0064, 1.007, 1.0075, 1.0077, 1.0077, 1.0076, 1.0074, 1.0072, 1.0068, 1.0064, 1.006, 1.0056, 1.0052, 1.0047, 1.0043, 1.0039, 1.0035, 1.0032, 1.0028, 1.0025, 1.0022, 1);
  --spring-close: linear(0, 0.0092, 0.0338, 0.0697, 0.1139, 0.1635, 0.2165, 0.2712, 0.3261, 0.3804, 0.4331, 0.4837, 0.5319, 0.5772, 0.6196, 0.659, 0.6953, 0.7287, 0.7592, 0.787, 0.8121, 0.8348, 0.8552, 0.8735, 0.8898, 0.9043, 0.9172, 0.9285, 0.9386, 0.9474, 0.9551, 0.9618, 0.9677, 0.9728, 0.9772, 0.981, 0.9842, 0.987, 0.9894, 0.9914, 0.9931, 0.9946, 0.9958, 0.9968, 0.9976, 0.9983, 0.9988, 0.9993, 0.9996, 0.9999, 1.0001, 1.0003, 1.0004, 1.0005, 1.0006, 1.0006, 1.0006, 1.0006, 1.0006, 1.0006, 1);
  --ease-out-panel: cubic-bezier(0.215, 0.61, 0.355, 1);
  --duration-panel: 0.3s;
}
/* Gate the remap if supporting engines without linear() (Monoloth ships the block ungated) */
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

Optional zero-overshoot companion from the BitChord docs: `--spring-envelope: linear(0, 0.0098, 0.0359, 0.074, 0.1205, 0.1725, 0.2278, 0.2846, 0.3414, 0.3971, 0.451, 0.5025, 0.5511, 0.5967, 0.6391, 0.6783, 0.7142, 0.7471, 0.7769, 0.8039, 0.8281, 0.8499, 0.8694, 0.8867, 0.902, 0.9156, 0.9275, 0.938, 0.9472, 0.9551, 0.9621, 0.9681, 0.9733, 0.9778, 0.9816, 0.9849, 0.9877, 0.99, 0.992, 0.9937, 0.9951, 0.9962, 0.9972, 0.998, 0.9986, 0.9991, 0.9995, 0.9998, 1.0001, 1.0003, 1.0004, 1.0005, 1.0006, 1.0006, 1.0006, 1.0006, 1.0006, 1.0006, 1.0005, 1);` (not shipped in Monoloth's tokens.css).

Generators:

```ts
// Sampled underdamped spring as CSS linear(): ~0.55 ≈ hero, ~0.7 ≈ soft
export function springLinear(zeta: number, omega = 10, steps = 64): string {
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const phase = Math.acos(zeta);
  const stops: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const x = u >= 1 ? 1
      : 1 - (Math.exp(-zeta * omega * u) / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * u + phase);
    stops.push(x.toFixed(4));
  }
  return `linear(${stops.join(', ')})`;
}
// Critically damped JS spring (~0.45s settle), used for WAAPI hero progress
const OMEGA = 7.5;
const NORM = 1 - (1 + OMEGA) * Math.exp(-OMEGA);
export function springStep(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return (1 - (1 + OMEGA * u) * Math.exp(-OMEGA * u)) / NORM;
}
```

WAAPI cubic-bezier fallbacks: hero `cubic-bezier(0.22, 1, 0.36, 1)`, close `cubic-bezier(0.32, 0.72, 0, 1)`.

## Theme runtime (`theme.ts`)

- `ThemeState = { skin: SkinId; color: string; custom: CustomColorSet[]; motion: MotionId; extension: string | null }`; defaults `skin: 'solid'`, `color: 'graphite'`, `custom: []`, `motion: 'fluid'`, `extension: null`.
- `SkinId = 'solid' | 'transparent' | 'acrylic' | 'glass' | 'frosted' | 'aero'`. Skin metadata list (`SKINS`) names/hints for the picker.
- `apply`: sets `root.dataset.skin`, `root.dataset.colors`, `root.dataset.motion`; when an extension theme is active also sets `root.dataset.extensionTheme = active.id` and swaps its stylesheet (otherwise deletes the attribute and clears the stylesheet); `emit()` dispatches `monolith:themechange` with state detail; `persist()` saves state. Selecting an extension theme sets `state.skin = theme.base`; custom colour set ids must match `/^custom-[a-z0-9-]+$/`.
- `FALLBACK_COLORS` mirrors graphite raw values; `FALLBACK_SURFACE_THEME = { palette: FALLBACK_COLORS, variables: {}, skin: 'solid', motion: 'fluid' }`.
- Custom colour sets: `COLOR_KEYS = [ink, canvas, pane, raised, overlay, sunken, accent, green, red, warning, blue]`; `normalizeHex` accepts `#rgb`, `#rrggbb`, `rgb()/rgba()` (via canvas fallback); `ruleFor(id, colors)` emits `[data-colors="id"]{color-scheme:<mode>; --c-*:…; --c-accent-contrast: <contrastText>; --c-shadow-color:…; --c-backdrop:…}` with `modeFor(canvas)`: relative luminance > 0.4 → light; `contrastText(accent)` picks `#f4f4f3` vs `#141414` by higher contrast ratio; light shadow `.18` / backdrop `.32`, dark `.50` / `.58`.

```ts
// Excerpt from theme.ts; COLOR_VARS maps the 11 keys to their CSS variable names.
const COLOR_VARS: Record<ColorKey, string> = {
  ink: '--c-ink', canvas: '--c-canvas', pane: '--c-pane', raised: '--c-raised',
  overlay: '--c-overlay', sunken: '--c-sunken', accent: '--c-accent',
  green: '--c-accent-green', red: '--c-accent-red', warning: '--c-accent-warning',
  blue: '--c-accent-blue'
};
// normalizeHex (theme.ts): accepts #rgb, #rrggbb, and rgb()/rgba() (canvas fallback), returns lowercase #rrggbb or null.
function luminance(hex: string): number {
  const value = normalizeHex(hex) ?? '#000000';
  const channels = [1, 3, 5].map((start) => {
    const channel = parseInt(value.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}
function modeFor(colors: ColorValues): 'light' | 'dark' {
  return luminance(colors.canvas) > 0.4 ? 'light' : 'dark';
}
function contrastText(color: string): string {
  const value = luminance(color);
  const light = luminance('#f4f4f3');
  const dark = luminance('#141414');
  const onLight = (Math.max(value, light) + 0.05) / (Math.min(value, light) + 0.05);
  const onDark = (Math.max(value, dark) + 0.05) / (Math.min(value, dark) + 0.05);
  return onLight >= onDark ? '#f4f4f3' : '#141414';
}
function ruleFor(id: string, colors: ColorValues): string {
  const mode = modeFor(colors);
  const shadow = mode === 'light' ? 'rgb(0 0 0 / 0.18)' : 'rgb(0 0 0 / 0.50)';
  const backdrop = mode === 'light' ? 'rgb(0 0 0 / 0.32)' : 'rgb(0 0 0 / 0.58)';
  const declarations = [`color-scheme:${mode}`];
  for (const key of COLOR_KEYS) declarations.push(`${COLOR_VARS[key]}:${colors[key]}`);
  declarations.push(`--c-accent-contrast:${contrastText(colors.accent)}`);
  declarations.push(`--c-shadow-color:${shadow}`);
  declarations.push(`--c-backdrop:${backdrop}`);
  return `[data-colors="${id}"]{${declarations.join(';')}}`;
}
```
- Theme API: `init`, `getSkins`, `setExtensionTheme(id)`, `setExtensionThemes`, `getColorSets`, `getState`, `setSkin`, `setColor`, `setMotion`, `readCurrentColors`, `readSurfaceTheme` (palette + collected root CSS variables + skin + motion), `previewColors`, `cancelPreview`, `saveColorSet`, `deleteColorSet`, `contrastRatio`.
- Fonts: `fonts.ts` manages built-in font families (Default, Bricolage Grotesk, Junicode, JetBrains Mono) + imported custom font files via Tauri commands; settings pick App/Terminal/Agent fonts; `font-picker.ts` is the searchable dropdown built on `createMenuFusion`.

## File map

| File | Role |
|---|---|
| `frontend/colors.css` | Derived `--c-*` ladder formulas + built-in colour sets + Graphite curated states |
| `frontend/tokens.css` | Semantic aliases, skin hook defaults, type/space/radius/sizing/motion/layers, `[data-motion="fluid"]` remap |
| `frontend/skins.css` | Solid/transparent/acrylic/aero/glass/frosted materials, skin-specific details, picker swatches, contrast/reduced-transparency overrides |
| `frontend/components.css` | Component styles + fluid blocks + reduced-motion collapse |
| `frontend/shell.css` | Shell layout + fluid shell transitions |
| `frontend/src/theme.ts` | Theme state/attributes, colour set generation, extension themes, surface theme snapshot |
| `frontend/src/liquid-glass.ts` | JS refraction enhancement for glass/frosted skins + dialogs |
| `frontend/src/extensions.ts`, `extension-services.ts`, `extension-surface.ts`, `extensions-ui.ts` | Theme/surface packs, per-surface theming |
| `frontend/src/fonts.ts`, `font-picker.ts` | Font families/imports, font dropdown |
| Tests | `src/theme.test.ts`, `src/motion.test.ts`, `src/liquid-glass.test.ts`, `skins.test.cjs` |
