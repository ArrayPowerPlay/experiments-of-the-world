/**
 * Custom optical glass shaders for Newton's prisms (no heavy `transmission` render pass).
 * Produces a crystal-clear body, razor-sharp bright edges, unmistakable iron-green crown tint,
 * heavier chromatic sparkle and rainbow fire for dense flint glass, and a faint inner light path.
 */
import { AdditiveBlending, Color, DoubleSide, FrontSide, ShaderMaterial, Vector3, type IUniform } from 'three';
import type { GlassId } from '../../types';

/** Optical tuning values separating crown (slightly green) and flint (sparkling crystal) visually. */
interface GlassPreset {
  bodyTint: string;
  edgeTint: string;
  bodyAlpha: number;
  tintStrength: number;
  edgeBoost: number;
  sparkle: number;
  dispersion: number;
  specPower: number;
}

const GLASS_PRESETS: Record<GlassId, GlassPreset> = {
  crown: {
    bodyTint: '#2ea87f',
    edgeTint: '#d8fff0',
    bodyAlpha: 0.068,
    tintStrength: 0.92,
    edgeBoost: 1.12,
    sparkle: 0.26,
    dispersion: 0.34,
    specPower: 76.0,
  },
  flint: {
    bodyTint: '#8cb4e6',
    edgeTint: '#ffffff',
    bodyAlpha: 0.038,
    tintStrength: 0.46,
    edgeBoost: 1.42,
    sparkle: 1.45,
    dispersion: 1.65,
    specPower: 140.0,
  },
};

const GLASS_VERTEX = /* glsl */ `
varying vec3 vNormalWorld;
varying vec3 vViewDir;
varying vec3 vLocalPos;
varying float vRelWorldY;

void main() {
  vLocalPos = position;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vRelWorldY = worldPos.y - modelMatrix[3].y;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - worldPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}`;

const GLASS_FRAGMENT = /* glsl */ `
varying vec3 vNormalWorld;
varying vec3 vViewDir;
varying vec3 vLocalPos;
varying float vRelWorldY;

uniform vec3 uBodyTint;
uniform vec3 uEdgeTint;
uniform vec3 uSunDir;
uniform float uBodyAlpha;
uniform float uTintStrength;
uniform float uEdgeBoost;
uniform float uSparkle;
uniform float uDispersion;
uniform float uSpecPower;
uniform float uTime;
uniform float uOpacity;

/** Smooth rainbow dispersion spectrum for crystal-glass fire along grazing edges. */
vec3 prismFire(float t) {
  return 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

void main() {
  vec3 N = normalize(vNormalWorld);
  vec3 V = normalize(vViewDir);
  bool front = gl_FrontFacing;
  if (!front) N = -N;

  float ndotv = max(dot(N, V), 0.0);
  // Keep body clear and concentrate reflection tightly at grazing angles so it reads as real glass.
  float fresnel = pow(1.0 - ndotv, 3.6);
  float sharpRim = pow(1.0 - ndotv, 7.5);
  float faceWeight = front ? 1.0 : 0.42;

  // Sharp studio/sunbeam specular glints (no milky wash).
  vec3 L1 = normalize(uSunDir);
  vec3 H1 = normalize(L1 + V);
  float spec1 = pow(max(dot(N, H1), 0.0), uSpecPower);

  vec3 L2 = normalize(vec3(0.45, 0.78, 0.68));
  vec3 H2 = normalize(L2 + V);
  float spec2 = pow(max(dot(N, H2), 0.0), uSpecPower * 0.7) * 0.75;

  // Bevelled edge proximity: thicker tint and crisp optical gleam at the prism ends and corners.
  float nearEnd = smoothstep(0.65, 0.755, abs(vLocalPos.z));
  float nearCorner = smoothstep(0.48, 0.76, length(vLocalPos.xy));
  float arris = max(nearEnd * 0.85, nearCorner * 0.65);

  // Crown shows clear sea-green absorption in thicker edges; flint stays icy water-clear.
  float edgeThickness = 0.25 + 0.95 * (fresnel * 0.65 + arris * 0.75);
  vec3 color = uBodyTint * uTintStrength * edgeThickness * (front ? 0.85 : 0.55);

  // Bright sharp glass edge reflections
  color += uEdgeTint * (fresnel * 0.62 + sharpRim * 1.15 + arris * 0.28) * uEdgeBoost * faceWeight;

  // Crisp specular highlights (hotter & tighter on flint)
  color += vec3(1.0, 0.97, 0.9) * spec1 * (1.9 + uSparkle * 1.9) * faceWeight;
  color += vec3(0.86, 0.94, 1.0) * spec2 * (1.2 + uSparkle * 0.85) * faceWeight;

  // Reflected warm shutter-window band across polished glass faces so it reads as solid optical glass
  vec3 R = reflect(-V, N);
  float winX = smoothstep(-0.92, -0.78, R.x) * smoothstep(-0.22, -0.36, R.x);
  float winY = smoothstep(0.18, 0.34, R.y) * smoothstep(0.82, 0.66, R.y);
  float winBar = 1.0 - smoothstep(0.0, 0.045, abs(R.y - 0.5));
  float windowRefl = winX * winY * (0.45 + 0.55 * winBar) * faceWeight;
  color += vec3(1.0, 0.9, 0.7) * windowRefl * 0.95;

  // Secondary cool ambient room reflection on the opposite upper bevel
  float roomGlint = smoothstep(0.32, 0.68, R.y) * smoothstep(-0.2, 0.55, R.x) * faceWeight;
  color += vec3(0.72, 0.84, 0.98) * roomGlint * 0.28;

  // Rich prismatic rainbow fire along bevels and internal face reflections of the spectrum colours
  float firePhase = dot(N, V) * 2.6 + vLocalPos.x * 1.5 + vLocalPos.y * 1.75 + vLocalPos.z * 0.45 + uTime * 0.05;
  vec3 fire = prismFire(firePhase);
  float fireMask = (sharpRim * 1.35 + fresnel * 0.68 + arris * 0.82 + spec1 * 1.05) * faceWeight;
  color += fire * fireMask * (0.14 + 0.98 * uDispersion);

  // Colours of the fan caught in the exit face (world Y: red low, green mid, violet high).
  float exitFace = smoothstep(0.08, 0.65, vNormalWorld.x);
  float specT = clamp(vRelWorldY / 0.52 + 0.5, 0.0, 1.0);
  vec3 cRed = vec3(1.0, 0.22, 0.12);
  vec3 cYellow = vec3(1.0, 0.72, 0.14);
  vec3 cGreen = vec3(0.22, 0.88, 0.42);
  vec3 cBlue = vec3(0.18, 0.68, 1.0);
  vec3 cViolet = vec3(0.58, 0.30, 1.0);
  vec3 spectralFan = mix(cRed, cYellow, smoothstep(0.0, 0.28, specT));
  spectralFan = mix(spectralFan, cGreen, smoothstep(0.28, 0.52, specT));
  spectralFan = mix(spectralFan, cBlue, smoothstep(0.52, 0.76, specT));
  spectralFan = mix(spectralFan, cViolet, smoothstep(0.76, 1.0, specT));
  float exitCatch = exitFace * (0.28 + 0.72 * max(fresnel * 1.1, arris * 0.9)) * faceWeight;
  color += spectralFan * exitCatch * (0.42 + 0.52 * uDispersion);

  // Fine pinpoint diamond-like glints on flint corners and bevels
  float cellA = sin(vLocalPos.x * 24.0 + vLocalPos.z * 11.0 + uTime * 0.55);
  float cellB = cos(vLocalPos.y * 21.0 - vLocalPos.z * 9.0 - uTime * 0.42);
  float twinkle = pow(max(cellA * cellB, 0.0), 11.0);
  color += mix(vec3(1.0), fire, 0.72) * twinkle * uSparkle * (arris * 1.15 + fresnel * 0.95) * 2.25;

  // Very clear body so the light chord inside stays crisp, while edges and the exit face catch the spectrum.
  float alpha = (
    uBodyAlpha * (0.52 + 0.85 * arris) * (front ? 1.0 : 0.42) +
    fresnel * 0.42 * faceWeight +
    sharpRim * 0.50 * faceWeight +
    arris * 0.22 * faceWeight +
    exitCatch * 0.28 +
    windowRefl * 0.34 +
    spec1 * 0.78 * faceWeight +
    spec2 * 0.34 * faceWeight
  );
  alpha = clamp(alpha, 0.0, 0.94) * uOpacity;

  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Creates the custom transparent optical glass material for a prism. */
export function createGlassMaterial(glass: GlassId): ShaderMaterial {
  const preset = GLASS_PRESETS[glass];
  const uniforms: Record<string, IUniform> = {
    uBodyTint: { value: new Color(preset.bodyTint) },
    uEdgeTint: { value: new Color(preset.edgeTint) },
    uSunDir: { value: new Vector3(-0.78, 0.52, 0.34).normalize() },
    uBodyAlpha: { value: preset.bodyAlpha },
    uTintStrength: { value: preset.tintStrength },
    uEdgeBoost: { value: preset.edgeBoost },
    uSparkle: { value: preset.sparkle },
    uDispersion: { value: preset.dispersion },
    uSpecPower: { value: preset.specPower },
    uTime: { value: 0 },
    uOpacity: { value: 1 },
  };

  return new ShaderMaterial({
    uniforms,
    vertexShader: GLASS_VERTEX,
    fragmentShader: GLASS_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
}

/** Safely sets a scalar uniform value when `noUncheckedIndexedAccess` is enabled. */
export function setUniformNumber(material: ShaderMaterial, name: string, value: number): void {
  const uniform = material.uniforms[name];
  if (uniform) uniform.value = value;
}

/** Safely updates a Color uniform value when `noUncheckedIndexedAccess` is enabled. */
export function setUniformColor(material: ShaderMaterial, name: string, hex: string): void {
  const uniform = material.uniforms[name];
  if (uniform) (uniform.value as Color).set(hex);
}

/** Updates an existing glass ShaderMaterial in place when the visitor switches crown ↔ flint. */
export function updateGlassMaterial(material: ShaderMaterial, glass: GlassId): void {
  const preset = GLASS_PRESETS[glass];
  setUniformColor(material, 'uBodyTint', preset.bodyTint);
  setUniformColor(material, 'uEdgeTint', preset.edgeTint);
  setUniformNumber(material, 'uBodyAlpha', preset.bodyAlpha);
  setUniformNumber(material, 'uTintStrength', preset.tintStrength);
  setUniformNumber(material, 'uEdgeBoost', preset.edgeBoost);
  setUniformNumber(material, 'uSparkle', preset.sparkle);
  setUniformNumber(material, 'uDispersion', preset.dispersion);
  setUniformNumber(material, 'uSpecPower', preset.specPower);
}

/** Updates an existing glass edge-highlight ShaderMaterial in place for crown ↔ flint. */
export function updateGlassEdgeMaterial(material: ShaderMaterial, glass: GlassId): void {
  const isFlint = glass === 'flint';
  setUniformColor(material, 'uColor', isFlint ? '#ffffff' : '#e0fff2');
  setUniformNumber(material, 'uOpacity', isFlint ? 0.52 : 0.42);
}

/**
 * Bright delicate edge-highlight material for thin chamfered glass arrises so every triangular
 * corner and end face gleams cleanly against both dark and warm backgrounds.
 */
export function createGlassEdgeMaterial(glass: GlassId): ShaderMaterial {
  const isFlint = glass === 'flint';
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(isFlint ? '#ffffff' : '#e0fff2') },
      uOpacity: { value: isFlint ? 0.52 : 0.42 },
    },
    vertexShader: /* glsl */ `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: FrontSide,
  });
}

/**
 * Faint luminous beam path scattered by tiny imperfections inside the glass prism.
 * Softly fades near the cylinder edges and faces so it looks suspended inside clear glass.
 */
export function createInnerBeamMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uColorCore: { value: new Color('#fff5d0') },
      uColorOuter: { value: new Color('#ffdc8a') },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      uniform vec3 uColorCore;
      uniform vec3 uColorOuter;
      uniform float uOpacity;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float center = pow(max(dot(N, V), 0.0), 2.4);
        float alongFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
        vec3 col = mix(uColorOuter, uColorCore, center);
        float alpha = center * (0.18 + 0.32 * alongFade) * uOpacity;
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: FrontSide,
  });
}
