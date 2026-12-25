# Motion tokens and springs

## Sampled spring tokens (verbatim)

From BitChord's `tokens.css` / Monoloth's `tokens.css` (Monoloth currently ships hero, soft, close; envelope is the optional zero-bounce companion from the BitChord docs).

```css
--spring-hero: linear(0, 0.0111, 0.0407, 0.0844, 0.1382, 0.1988, 0.2634, 0.3297, 0.3961, 0.4611, 0.5236, 0.5828, 0.6381, 0.6893, 0.7361, 0.7785, 0.8165, 0.8502, 0.8799, 0.9057, 0.928, 0.9471, 0.9632, 0.9766, 0.9877, 0.9966, 1.0037, 1.0092, 1.0133, 1.0162, 1.0182, 1.0194, 1.0199, 1.0199, 1.0194, 1.0186, 1.0177, 1.0165, 1.0152, 1.0139, 1.0126, 1.0113, 1.01, 1.0088, 1.0077, 1.0066, 1.0056, 1.0048, 1.004, 1.0033, 1.0026, 1.0021, 1.0016, 1.0012, 1.0009, 1.0006, 1.0003, 1.0001, 1, 0.9999, 1);
--spring-soft: linear(0, 0.0085, 0.0314, 0.0656, 0.108, 0.1564, 0.2088, 0.2634, 0.319, 0.3744, 0.4287, 0.4814, 0.5318, 0.5796, 0.6246, 0.6666, 0.7054, 0.7412, 0.774, 0.8038, 0.8307, 0.8549, 0.8766, 0.8959, 0.9129, 0.928, 0.9411, 0.9525, 0.9624, 0.9709, 0.9782, 0.9843, 0.9894, 0.9937, 0.9972, 1, 1.0023, 1.004, 1.0054, 1.0064, 1.007, 1.0075, 1.0077, 1.0077, 1.0076, 1.0074, 1.0072, 1.0068, 1.0064, 1.006, 1.0056, 1.0052, 1.0047, 1.0043, 1.0039, 1.0035, 1.0032, 1.0028, 1.0025, 1.0022, 1);
--spring-envelope: linear(0, 0.0098, 0.0359, 0.074, 0.1205, 0.1725, 0.2278, 0.2846, 0.3414, 0.3971, 0.451, 0.5025, 0.5511, 0.5967, 0.6391, 0.6783, 0.7142, 0.7471, 0.7769, 0.8039, 0.8281, 0.8499, 0.8694, 0.8867, 0.902, 0.9156, 0.9275, 0.938, 0.9472, 0.9551, 0.9621, 0.9681, 0.9733, 0.9778, 0.9816, 0.9849, 0.9877, 0.99, 0.992, 0.9937, 0.9951, 0.9962, 0.9972, 0.998, 0.9986, 0.9991, 0.9995, 0.9998, 1.0001, 1.0003, 1.0004, 1.0005, 1.0006, 1.0006, 1.0006, 1.0006, 1.0006, 1.0006, 1.0005, 1);
--spring-close: linear(0, 0.0092, 0.0338, 0.0697, 0.1139, 0.1635, 0.2165, 0.2712, 0.3261, 0.3804, 0.4331, 0.4837, 0.5319, 0.5772, 0.6196, 0.659, 0.6953, 0.7287, 0.7592, 0.787, 0.8121, 0.8348, 0.8552, 0.8735, 0.8898, 0.9043, 0.9172, 0.9285, 0.9386, 0.9474, 0.9551, 0.9618, 0.9677, 0.9728, 0.9772, 0.981, 0.9842, 0.987, 0.9894, 0.9914, 0.9931, 0.9946, 0.9958, 0.9968, 0.9976, 0.9983, 0.9988, 0.9993, 0.9996, 0.9999, 1.0001, 1.0003, 1.0004, 1.0005, 1.0006, 1.0006, 1.0006, 1.0006, 1.0006, 1.0006, 1);
--ease-out-panel: cubic-bezier(0.215, 0.61, 0.355, 1);
--duration-panel: 0.3s;
```

Cubic-bezier WAAPI fallbacks: hero `cubic-bezier(0.22, 1, 0.36, 1)`, close `cubic-bezier(0.32, 0.72, 0, 1)`.

## Monoloth legacy + fluid token map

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
}
[data-motion="fluid"] {
  --ease-spring: var(--spring-hero);
  --ease-in-out: var(--spring-soft);
  --ease-out: var(--ease-out-panel);
  --dur-overlay: var(--duration-panel);
  --dur-exit: 180ms;
}
```

When supporting engines without `linear()` easing, wrap the fluid remap in `@supports (transition-timing-function: linear(0, 1)) { … }` so those engines keep the legacy cubic-bezier aliases instead of dropping declarations. WAAPI callers get a cubic-bezier retry via `runAnim`.

`motionMode()` reads `document.documentElement.dataset.motion === 'legacy' ? 'legacy' : 'fluid'` (defaults to `'fluid'` when no DOM). `reducedMotion()` reads `matchMedia('(prefers-reduced-motion: reduce)')`.

## Generating your own `linear()` springs

Sampled underdamped spring step response:

```ts
export function springLinear(zeta: number, omega = 10, steps = 64): string {
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const phase = Math.acos(zeta);
  const stops: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = u >= 1 ? 1
      : 1 - (Math.exp(-zeta * omega * u) / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * u + phase);
    stops.push(x.toFixed(4));
  }
  return `linear(${stops.join(', ')})`;
}
// ~0.55 ≈ hero, ~0.7 ≈ soft, 1 → use critically-damped form.
```

Critically-damped (zero-overshoot) spring used in JS/WAAPI (`motion.ts`):

```ts
const OMEGA = 7.5; // ≈ 0.45s settle
const NORM = 1 - (1 + OMEGA) * Math.exp(-OMEGA);
export function springStep(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return (1 - (1 + OMEGA * u) * Math.exp(-OMEGA * u)) / NORM;
}
```

## Typical durations by interaction

| Motion | Duration | Easing |
|---|---|---|
| Hover / press feedback | 0.1–0.25s | `ease-out` |
| Icon state morphs | 0.34–0.58s | `--spring-soft` / `--spring-hero` |
| Panel / drawer | 0.3s | `--ease-out-panel` |
| Menu open / close | 0.5s / 0.3s | `--spring-hero` / `--spring-close` |
| Hero surface morph | 480ms open / 480ms close (reduced: 150ms fade-in on open, immediate close) | critically-damped spring (open), ease-out cubic (close) |
| Page column entrance | 0.56s + 0.06s delay | `--spring-soft`, `backwards` |
| Close exits (chrome) | 0.18–0.24s | `ease-in` |
| Dialog fusion open | 500ms size/position, 340ms radius, 200ms opacity, 460ms frame (+30ms delay) | `--spring-hero`, `ease-out`, `ease-out`, `--spring-soft` |
| Dialog fusion close | 300ms, radius 260ms, frame 240ms | `--spring-close`, `ease-out`, `ease-in` |
| Reveal (`revealElement`) | fluid 320ms / legacy 150ms | `--spring-soft` or `--ease-out-panel` (fluid), `--ease-out` (legacy) |
| Ghost settle (`settleGhost`) | 240ms to target / 160ms drop | `--spring-soft` |
| Pill flight (`placePillFluid`) | 420ms, cleanup at 460ms | `--spring-hero` |
| Segmented/nav/card indicator | 420ms position, 340ms size; 220ms while dragging | `--spring-hero` |
| Switch thumb | transform 420ms, size/top 340ms; dragging size/top 220ms | `--spring-hero` |
| Slider fill / handle | clip-path 420ms; handle left 420ms, shape 340ms; dragging shape 220ms | `--spring-hero` |
| Tooltip open / close | opacity 160ms / 120ms; transform 340ms / 220ms | `ease-out`/`--spring-soft`; `ease-in`/`--spring-close` |
| Toast enter / leave | opacity 180ms; transform 340ms / 260ms | `ease-out`/`--spring-soft`; `ease-in`/`--spring-close` |
| Press scale release (`.btn`, `.icon-btn`, `.agent-choice`, `.setting--button`) | transform 420ms | `--spring-hero` |
| Chevron rotate | 340ms | `--spring-soft` |
| Ghost pickup | 340ms, `backwards` | `--spring-hero` |
