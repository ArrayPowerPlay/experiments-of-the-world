/**
 * GLSL shaders for the Newton beam visuals: warm sunlit dusty shaft, continuous spectral colour
 * fan with per-pixel texture lookup (zero banding), capsule wall band with tinted falloff,
 * monotonic radial spots (brightest at the centre), and twinkling dust motes.
 */

/** Shared vertex shader for textured/gradient quads carrying UV coordinates. */
export const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Warm sunlight shaft shader for dusty air in a miniature room.
 * Supports both additive luminous shafts (with a soft bright heart brightest at the hole)
 * and normal-blended internal glass beams touching both faces cleanly.
 */
export const SUNBEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uTime;
  uniform float uFadeStart;
  uniform float uFadeEnd;
  uniform float uEdgeTint; // 0 = pure warm sun, >0 = faint red/violet edges inside glass
  uniform float uAlongStart; // brightness multiplier at start (vUv.x = 0)
  uniform float uAlongEnd;   // brightness multiplier at end (vUv.x = 1)
  uniform float uCoreBoost;  // soft bright heart boost (0 = flat soft shaft, >0 = luminous core)
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    // vUv.y runs across the beam width (0..1); vUv.x runs from start (0) to end (1).
    float across = abs(vUv.y - 0.5) * 2.0;

    // Broad feathery outer body with a soft bright heart (Gaussian, no hard line).
    float body = smoothstep(1.0, 0.22, across) * exp(-across * across * 1.9);
    float heart = exp(-across * across * 5.2) * uCoreBoost;
    float radial = body + heart;

    // Brightest right at the hole where sunlight enters, gently softening along the shaft.
    float along = mix(uAlongStart, uAlongEnd, pow(clamp(vUv.x, 0.0, 1.0), 0.72));
    float fadeStart = uFadeStart > 0.001 ? smoothstep(0.0, uFadeStart, vUv.x) : 1.0;
    float fadeEnd = uFadeEnd > 0.001 ? smoothstep(1.0, 1.0 - uFadeEnd, vUv.x) : 1.0;

    // Slow drifting dusty air mottling so the beam feels luminous and alive.
    float dustA = noise2(vec2(vUv.x * 7.5 - uTime * 0.14, vUv.y * 3.8 + uTime * 0.06));
    float dustB = noise2(vec2(vUv.x * 16.0 - uTime * 0.23, vUv.y * 7.0 - uTime * 0.09));
    float haze = 0.84 + 0.20 * dustA + 0.12 * dustB;

    float alpha = clamp(radial * along * fadeStart * fadeEnd * haze * uIntensity, 0.0, 1.0);
    // Warm golden edges shifting slightly brighter warm-white at the soft heart.
    vec3 col = mix(uColor, vec3(1.0, 0.97, 0.88), clamp(heart * 0.75, 0.0, 1.0));

    // Faint chromatic edge dispersion developing near the exit face of the glass prism.
    if (uEdgeTint > 0.001) {
      float edgeProgress = smoothstep(0.35, 1.0, vUv.x) * uEdgeTint;
      float lowEdge = smoothstep(0.5, 0.05, vUv.y) * edgeProgress;
      float highEdge = smoothstep(0.5, 0.95, vUv.y) * edgeProgress;
      col = mix(col, vec3(0.95, 0.30, 0.14), lowEdge * 0.48);
      col = mix(col, vec3(0.36, 0.38, 0.98), highEdge * 0.48);
    }

    gl_FragColor = vec4(col, alpha);
  }
`;

/** Soft radial flare right where sunlight enters through the round shutter hole. */
export const HOLE_GLOW_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    float dx = (vUv.x - 0.5) * 2.0;
    float dy = (vUv.y - 0.5) * 2.0;
    float r = sqrt(dx * dx + dy * dy);
    if (r > 1.0) discard;
    float core = exp(-r * r * 6.5);
    float halo = exp(-r * r * 2.3) * 0.48;
    float a = clamp((core + halo) * smoothstep(1.0, 0.25, r) * uIntensity, 0.0, 1.0);
    vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), core * 0.85);
    gl_FragColor = vec4(col, a);
  }
`;

/** Vertex shader for the continuous spectral colour fan mesh. */
export const FAN_VERTEX = /* glsl */ `
  attribute float aAlpha;
  attribute float aAcross;
  attribute float aAlong;
  attribute float aWhiteMix;
  attribute vec3 aTint;
  varying float vAlpha;
  varying float vAcross;
  varying float vAlong;
  varying float vWhiteMix;
  varying vec3 vTint;

  void main() {
    vAlpha = aAlpha;
    vAcross = aAcross;
    vAlong = aAlong;
    vWhiteMix = aWhiteMix;
    vTint = aTint;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Fragment shader for the continuous colour fan, isolated single-colour shaft, and joined white
 * shaft. Samples a smooth 1D spectral texture per pixel so there are zero stripes or Mach bands.
 * Uses NormalBlending so colours stay saturated even where the fan crosses the bright right wall.
 */
export const FAN_FRAGMENT = /* glsl */ `
  uniform sampler2D uSpectrum;
  uniform vec3 uWarmSun;
  uniform float uIntensity;
  uniform float uTime;
  varying float vAlpha;
  varying float vAcross;
  varying float vAlong;
  varying float vWhiteMix;
  varying vec3 vTint;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    // Organic drifting dust mottling shared across all beam modes.
    float dustA = noise2(vec2(vAlong * 8.0 - uTime * 0.14, vAcross * 4.5 + uTime * 0.05));
    float dustB = noise2(vec2(vAlong * 17.0 - uTime * 0.21, vAcross * 9.0 - uTime * 0.08));
    float haze = 0.84 + 0.18 * dustA + 0.10 * dustB;

    if (vAcross > 3.5) {
      // Joined white beam leaving the second prism: warm sunlight with faint coloured edges.
      float u = clamp(vAcross - 4.0, 0.0, 1.0);
      float across = abs(u - 0.5) * 2.0;
      float body = smoothstep(1.0, 0.24, across);
      float alpha = clamp(vAlpha * body * haze * uIntensity * 1.02, 0.0, 0.86);
      // Faint red/amber bottom edge and faint blue/violet top edge.
      float lowEdge = smoothstep(0.45, 0.04, u);
      float highEdge = smoothstep(0.55, 0.96, u);
      vec3 col = mix(uWarmSun, vec3(0.96, 0.42, 0.18), lowEdge * 0.34);
      col = mix(col, vec3(0.40, 0.44, 0.95), highEdge * 0.34);
      gl_FragColor = vec4(col, alpha);
    } else if (vAcross > 1.5) {
      // Single-colour shaft past the hole board: broad soft sunlit cross-section, no neon core.
      float u = clamp(vAcross - 2.0, 0.0, 1.0);
      float across = abs(u - 0.5) * 2.0;
      float body = smoothstep(1.0, 0.28, across);
      float alpha = clamp(vAlpha * body * haze * uIntensity * 0.84, 0.0, 0.78);
      gl_FragColor = vec4(vTint, alpha);
    } else {
      // Continuous spectral fan sampled per pixel from the 1D spectrum texture (zero stripes).
      float u = clamp(vAcross, 0.0, 1.0);
      vec3 specCol = texture2D(uSpectrum, vec2(0.5, u)).rgb;

      // Near the prism (or where colours rejoin inside the second prism), the middle is warm white
      // while the outer bottom/top edges already show red/orange and blue/violet fringes.
      float centerWeight = 1.0 - smoothstep(0.08, 0.46, abs(u - 0.5));
      float whiteAmount = clamp(vWhiteMix * centerWeight, 0.0, 1.0);
      vec3 col = mix(specCol, uWarmSun, whiteAmount);

      float edgeFade = smoothstep(0.0, 0.08, u) * smoothstep(1.0, 0.92, u);
      float alpha = clamp(vAlpha * edgeFade * haze * uIntensity, 0.0, 0.92);
      gl_FragColor = vec4(col, alpha);
    }
  }
`;

/**
 * Wall projection shader for the right white wall (`WALL_X`).
 * Renders in a single pass with NormalBlending so brightness is strictly highest in the centre
 * (no dark donut/ring artifacts) and colours stay richly saturated with a weak colour-matched halo.
 */
export const WALL_BAND_FRAGMENT = /* glsl */ `
  uniform sampler2D uSpectrum;
  uniform float uOpacity;
  uniform float uMode; // 0 = dark, 1 = band, 2 = single, 3 = white
  uniform vec3 uSpotColor;
  uniform float uAspect; // height / width for true circular capsule ends
  varying vec2 vUv;

  void main() {
    if (uMode < 0.5 || uOpacity <= 0.001) discard;

    // Centered coordinates in units of half-width: x in [-1, 1], y in [-uAspect, uAspect].
    float x = (vUv.x - 0.5) * 2.0;
    float y = (vUv.y - 0.5) * 2.0 * uAspect;

    if (uMode < 1.5) {
      // Full upright spectral band with true semicircular rounded ends (capsule SDF).
      float radius = 0.72;
      float straightHalf = max(0.0, uAspect - radius - 0.14);
      float cy = max(0.0, abs(y) - straightHalf);
      float dist = length(vec2(x, cy));

      // Saturated body + weaker, tight outer halo strictly carrying the band's own adjacent colours.
      float core = 1.0 - smoothstep(radius * 0.22, radius * 0.86, dist);
      float softHalo = exp(-dist * dist * 5.6) * 0.09 * smoothstep(1.16, 0.34, dist);
      float shape = clamp(core * 0.94 + softHalo, 0.0, 0.95);

      vec3 spec = texture2D(uSpectrum, vec2(0.5, clamp(vUv.y, 0.0, 1.0))).rgb;
      float a = clamp(shape * uOpacity, 0.0, 0.94);
      if (a < 0.003) discard;
      gl_FragColor = vec4(spec, a);
    } else {
      // Single-colour spot (mode 2) or joined white spot (mode 3).
      // Single monotonic radial falloff: strictly brightest at r = 0, soft edge, zero ring.
      float dx = (vUv.x - 0.5) * 2.0;
      float dy = (vUv.y - 0.5) * 2.0;
      float r = sqrt(dx * dx + dy * dy);
      float core = exp(-r * r * 5.8);
      float soft = exp(-r * r * 2.3) * 0.24;
      float shape = (core * 0.82 + soft) * smoothstep(1.0, 0.34, r);
      float a = clamp(shape * uOpacity, 0.0, 0.94);
      if (a < 0.003) discard;

      // Slight warm lift strictly at the very centre for the joined white spot; never a dark hole.
      vec3 col = uSpotColor;
      if (uMode > 2.5) {
        col = mix(uSpotColor, vec3(1.0, 0.97, 0.89), smoothstep(0.45, 0.0, r) * 0.45);
      }
      gl_FragColor = vec4(col, a);
    }
  }
`;

/**
 * Spectral band painted on the left face of the hole board, showing the blocked colours clearly
 * around the open round aperture hole (transparent cutout at the hole).
 */
export const BOARD_BAND_FRAGMENT = /* glsl */ `
  uniform sampler2D uSpectrum;
  uniform float uOpacity;
  uniform float uAspect;       // height / width
  uniform float uHoleV;        // normalized hole height in [0, 1]
  uniform float uHoleRadiusU;  // normalized half-width of hole cutout
  uniform float uHoleRadiusV;  // normalized half-height of hole cutout
  varying vec2 vUv;

  void main() {
    if (uOpacity <= 0.001) discard;

    // Clean transparent cutout right over the hole so only blocked colours paint the wood.
    float hdu = (vUv.x - 0.5) / max(uHoleRadiusU, 0.01);
    float hdv = (vUv.y - uHoleV) / max(uHoleRadiusV, 0.01);
    float holeMask = smoothstep(0.88, 1.18, sqrt(hdu * hdu + hdv * hdv));
    if (holeMask < 0.01) discard;

    // Soft upright capsule across the blocked portion of the board.
    float x = (vUv.x - 0.5) * 2.0;
    float y = (vUv.y - 0.5) * 2.0 * uAspect;
    float radius = 0.78;
    float straightHalf = max(0.0, uAspect - radius - 0.12);
    float cy = max(0.0, abs(y) - straightHalf);
    float dist = length(vec2(x, cy));

    float core = 1.0 - smoothstep(radius * 0.18, radius * 0.88, dist);
    float softEdge = exp(-dist * dist * 4.8) * 0.14 * smoothstep(1.2, 0.3, dist);
    float shape = clamp(core * 0.94 + softEdge, 0.0, 0.96);

    vec3 spec = texture2D(uSpectrum, vec2(0.5, clamp(vUv.y, 0.0, 1.0))).rgb;
    float a = clamp(shape * holeMask * uOpacity, 0.0, 0.94);
    if (a < 0.004) discard;
    gl_FragColor = vec4(spec, a);
  }
`;

/** Subtle floor bounce glow spilled by the wall band onto the floor near `WALL_X`. */
export const FLOOR_SPILL_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float dx = vUv.x; // 0 at wall, 1 further into room
    float dz = abs(vUv.y - 0.5) * 2.0;
    float falloff = exp(-dx * 3.4) * exp(-dz * dz * 3.6);
    float a = falloff * uOpacity;
    if (a < 0.002) discard;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

/** Vertex shader for twinkling dust sparkles coloured strictly by the light at their position. */
export const DUST_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aLight;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Non-commensurate twinkle rates so the swarm feels alive and never loops visibly.
    float twinkle = 0.52
      + 0.32 * sin(uTime * 1.55 + aPhase * 6.2831853)
      + 0.16 * sin(uTime * 2.71 + aPhase * 17.1);
    vAlpha = aLight * clamp(twinkle, 0.0, 1.0);
    vColor = aColor;

    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float perspective = 26.0 / max(-mvPos.z, 1.0);
    gl_PointSize = aLight > 0.01 ? aSize * perspective * uPixelRatio : 0.0;
    gl_Position = projectionMatrix * mvPos;
  }
`;

/** Fragment shader for soft glowing dust motes. */
export const DUST_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha < 0.005) discard;
    vec2 c = gl_PointCoord - 0.5;
    float r2 = dot(c, c);
    if (r2 > 0.25) discard;
    float core = exp(-r2 * 28.0);
    float halo = exp(-r2 * 8.5) * 0.32;
    float a = (core + halo) * vAlpha;
    gl_FragColor = vec4(vColor * a, a);
  }
`;
