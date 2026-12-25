/**
 * Procedural undyed woven linen surface for the draped cloths covering upcoming experiments.
 * Baked once per renderer via `bakeSurface`. Uses `PALETTE.linen` so it fits the site's warm style.
 */
import { PALETTE } from '../../../scene/look';
import type { SurfaceSpec } from '../../../scene/textures/bakeSurface';

/** Hand-woven linen cloth: fine warp and weft threads, subtle slub thickness variation and soft matte roughness. */
export const LINEN: SurfaceSpec = {
  name: 'home-linen',
  width: 512,
  height: 512,
  size: [2.4, 2.4],
  colors: {
    cLinen: PALETTE.linen,
    cShadow: '#c7b596',
    cHighlight: '#f7efe0',
  },
  glsl: /* glsl */ `
    Surface surface(vec2 uv) {
      float warpFreq = 128.0;
      float weftFreq = 128.0;
      vec2 grid = uv * vec2(warpFreq, weftFreq);
      vec2 cell = floor(grid);
      vec2 local = fract(grid);

      // Checkerboard over-under weave pattern.
      float over = mod(cell.x + cell.y, 2.0);
      float threadX = sin(local.x * 3.14159);
      float threadY = sin(local.y * 3.14159);

      // Natural yarn slub: slight unevenness along each thread.
      float slubX = 0.85 + 0.3 * noise(vec2(cell.x * 0.13, uv.y * 10.0), ivec2(16, 10));
      float slubY = 0.85 + 0.3 * noise(vec2(uv.x * 10.0, cell.y * 0.13), ivec2(10, 16));
      float weave = mix(threadY * slubY, threadX * slubX, over);

      // Broad tonal variation so the large cloth reads like organic dyed-free fabric.
      float cloud = fbm(uv * 4.0, ivec2(4), 3);
      float micro = noise(uv * 32.0, ivec2(32));

      Surface s;
      vec3 base = mix(cLinen, cHighlight, 0.25 * cloud + 0.12 * micro);
      base = mix(cShadow, base, clamp(0.62 + 0.38 * weave, 0.0, 1.0));
      s.color = base;
      s.height = weave * 0.0045 + cloud * 0.0012;
      s.roughness = 0.88 + 0.09 * (1.0 - weave) + 0.03 * micro;
      return s;
    }`,
};
