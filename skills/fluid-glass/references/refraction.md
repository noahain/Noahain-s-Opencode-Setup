# Refraction implementation reference

## Displacement map math

The map encodes, per pixel, how far `feDisplacementMap` should shift the backdrop sample. Red = x shift, green = y shift, blue = 128, alpha = 255. Mid-grey (128) is neutral; `128 + 127 * shift / amount` means `+amount → 255`, `-amount → ~0`.

```ts
function sdRoundedRect(x: number, y: number, halfW: number, halfH: number, radius: number): number {
  const cx = Math.abs(x) - (halfW - radius);
  const cy = Math.abs(y) - (halfH - radius);
  const outside = Math.hypot(Math.max(cx, 0), Math.max(cy, 0)) - radius;
  const inside = Math.min(Math.max(cx, cy), 0);
  return outside + inside;
}

function gradSdRoundedRect(x: number, y: number, halfW: number, halfH: number, radius: number): readonly [number, number] {
  const cx = Math.abs(x) - (halfW - radius);
  const cy = Math.abs(y) - (halfH - radius);
  const sx = x === 0 ? 1 : Math.sign(x);
  const sy = y === 0 ? 1 : Math.sign(y);
  if (cx >= 0 || cy >= 0) {
    const gx = Math.max(cx, 0);
    const gy = Math.max(cy, 0);
    const len = Math.hypot(gx, gy) || 1;
    return [sx * (gx / len), sy * (gy / len)];
  }
  const gradX = cx >= cy ? 1 : 0;
  return [sx * gradX, sy * (1 - gradX)];
}

function circleMap(x: number): number {
  const c = Math.max(-1, Math.min(1, x));
  return 1 - Math.sqrt(1 - c * c);
}

interface DisplacementOptions {
  radius: number;            // CSS px, clamped to half min dimension
  amount: number;            // max displacement px (24)
  refractionHeight: number;  // edge band width px (24)
  depthEffect?: number;      // default 1: adds radial bulge direction
}

function buildDisplacementPixels(width: number, height: number, o: DisplacementOptions): Uint8ClampedArray {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const data = new Uint8ClampedArray(new ArrayBuffer(w * h * 4));
  const halfW = w / 2, halfH = h / 2;
  const radius = Math.min(o.radius, Math.min(halfW, halfH));
  const gradRadius = Math.min(radius * 1.5, Math.min(halfW, halfH));
  const depthEffect = o.depthEffect ?? 1;
  const amount = o.amount;
  const band = Math.min(Math.max(o.refractionHeight, 0), Math.min(halfW, halfH));
  const encode = (shift: number) => Math.max(0, Math.min(255, Math.round(128 + 127 * (amount ? shift / amount : 0))));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = x - halfW, cy = y - halfH;
      let shiftX = 0, shiftY = 0;
      const sd = sdRoundedRect(cx, cy, halfW, halfH, radius);
      if (sd < 0 && band > 0 && -sd < band) {
        const profile = circleMap(1 - -sd / band);
        const [rawGx, rawGy] = gradSdRoundedRect(cx, cy, halfW, halfH, gradRadius);
        const len = Math.hypot(cx, cy) || 1;
        const gx = rawGx + depthEffect * (cx / len);
        const gy = rawGy + depthEffect * (cy / len);
        const glen = Math.hypot(gx, gy) || 1;
        const d = profile * amount;
        shiftX = -d * (gx / glen);   // negative: sample inward at the rim (lens magnification)
        shiftY = -d * (gy / glen);
      }
      const i = (y * w + x) * 4;
      data[i] = encode(shiftX);
      data[i + 1] = encode(shiftY);
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  return data;
}
```

Notes:
- Interior (`-sd >= band`) samples the backdrop untouched.
- `circleMap(1 - -sd/band)` peaks at the rim and falls to 0 at the band's inner edge.
- `depthEffect` adds the radial direction `(cx, cy)/len` to the SDF gradient before normalising → bulged lens instead of pure edge bend.
- The same math drives Android's AGSL shader (`content.eval(refractedCoord)`), with `refractionAmount` passed negative from Kotlin.

## Map generation and caching (Monoloth)

```ts
const MAP_SCALE = 0.5;               // half CSS-pixel resolution
const MAP_CACHE_LIMIT = 16;
const mapCache = new Map<string, string>(); // data URI per size/radius/params

function displacementMapUri(cssW, cssH, radius, amount, refractionHeight, depthEffect): string {
  const mapW = Math.max(1, Math.round(cssW * MAP_SCALE));
  const mapH = Math.max(1, Math.round(cssH * MAP_SCALE));
  const pixels = buildDisplacementPixels(mapW, mapH, {
    radius: radius * MAP_SCALE,
    amount: amount * MAP_SCALE,
    refractionHeight: refractionHeight * MAP_SCALE,
    depthEffect
  });
  const canvas = document.createElement('canvas');
  canvas.width = mapW; canvas.height = mapH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.putImageData(new ImageData(pixels, mapW, mapH), 0, 0);
  return canvas.toDataURL();
}

function cachedDisplacementMapUri(...): string {
  const key = [cssW, cssH, radius, amount, refractionHeight, depthEffect]
    .map((v) => Math.round(v * 100) / 100).join('|');
  const hit = mapCache.get(key);
  if (hit !== undefined) { mapCache.delete(key); mapCache.set(key, hit); return hit; } // LRU touch
  const uri = displacementMapUri(...);
  if (!uri) return uri;
  mapCache.set(key, uri);
  while (mapCache.size > MAP_CACHE_LIMIT) {
    const oldest = mapCache.keys().next().value;
    if (oldest === undefined) break;
    mapCache.delete(oldest);
  }
  return uri;
}
```

## SVG filter wiring

Monoloth keeps one shared hidden host:

```html
<svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <defs>
    <filter id="monolith-lg-1" filterUnits="userSpaceOnUse" x="0" y="0" width="W" height="H" color-interpolation-filters="sRGB">
      <feImage href="data:image/png;base64,..." x="0" y="0" width="W" height="H" preserveAspectRatio="none" result="map" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale="48" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>
</svg>
```

- Filter region must match the element box or corners clip; `feDisplacementMap scale = amount * 2` (24 → 48).
- Multiple elements share the host; cleanup removes only the element's own `<filter>`.
- Applied CSS: `backdrop-filter: saturate(170%) blur(${blur}px) brightness(1.04) url(#${filterId})` and the `-webkit-` twin. The base stylesheet keeps the plain frost value so browsers that reject the `url()` layer still render frosted glass.

## Lifecycle (`enhanceLiquidGlass`)

1. Read `amount` (default 24), `blur` (default 4, or 24 when `data-skin="frosted"`), `refractionHeight` (default 24), `depthEffect` (default 1).
2. `glassActive()` = skin is `glass` or `frosted` AND not `(prefers-reduced-transparency: reduce)` AND not `(prefers-contrast: more)`.
3. `refresh(force)`:
   - `w = el.offsetWidth`, `h = el.offsetHeight`; if `< 2px` or not active → `clearStyle()`.
   - Skip if unchanged and already applied (unless forced).
   - Radius: computed `border-top-left-radius`; `%` → `min(w,h)/2`; parse px; fallback `min(22, min(w,h)/2)`.
   - `refractionHeight = min(option ?? 24, min(w,h)/2)`.
   - Get cached data URI; create filter/image/displacement on first use; set attributes for current size; set backdrop-filter.
4. `ResizeObserver` schedules one rAF refresh (`frame` guard).
5. Listen to `prefers-reduced-transparency`, `prefers-contrast` `change`, and `window` `'monolith:themechange'`; call `refresh(true)` / `clearStyle()`.
6. Initial `refresh(true)`.
7. Cleanup: `cleaned = true`; disconnect observer; cancel rAF; remove listeners; remove `filterEl`; `clearStyle()` (remove both backdrop-filter properties).

`installLiquidGlassDialogs()` runs once and enhances all `dialog.modal, dialog.palette`.

## Chromatic aberration (optional, not implemented in Monoloth)

Android shader: split into 7 channel taps offset along the displacement by `chromaticAberration * (centeredCoord.x * centeredCoord.y) / (halfSize.x * halfSize.y)` — zero on the centre axes, maximal at corners. Web cheap approximation: three `feColorMatrix` copies of the source (R only / G only / B only), displace each with slightly different scales (`amount*2*1.08 / *1.0 / *0.92`), recombine with `feBlend mode="screen"`. Sketch:

```svg
<filter id="lg-rgb" filterUnits="userSpaceOnUse" x="0" y="0" width="W" height="H" color-interpolation-filters="sRGB">
  <feImage href="data:image/png;base64,..." x="0" y="0" width="W" height="H" preserveAspectRatio="none" result="map" />
  <!-- three displaced copies, different scales -->
  <feDisplacementMap in="SourceGraphic" in2="map" scale="52" xChannelSelector="R" yChannelSelector="G" result="dispR" />
  <feDisplacementMap in="SourceGraphic" in2="map" scale="48" xChannelSelector="R" yChannelSelector="G" result="dispG" />
  <feDisplacementMap in="SourceGraphic" in2="map" scale="44" xChannelSelector="R" yChannelSelector="G" result="dispB" />
  <!-- isolate channels (R / G / B matrices), then recombine -->
  <feColorMatrix in="dispR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
  <feColorMatrix in="dispG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
  <feColorMatrix in="dispB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
  <feBlend in="r" in2="g" mode="screen" result="rg" />
  <feBlend in="rg" in2="b" mode="screen" />
</filter>
```

Triple cost — drop first when profiling; Android's glass-performance mode disables lens/dispersion entirely. Scale values are illustrative (`±8%`); tune against the `2 × amount` base (48).
