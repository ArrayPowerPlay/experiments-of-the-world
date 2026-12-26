/**
 * Custom translucent glass shader material for the vacuum chamber panes.
 * Reads clearly as glass via crisp bevelled edge highlights, subtle Fresnel sheen, and soft diagonal
 * sun streaks, while keeping objects, ropes, and after-images inside completely clear.
 * Avoids `transmission` so the scene is not rendered a second time.
 */
import { DoubleSide, ShaderMaterial } from 'three';

const VERTEX = /* glsl */ `
  varying vec2 vPaneUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vPaneUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uStreakShift;

  varying vec2 vPaneUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    // Flip normal toward camera so both outer and far inner panes catch Fresnel smoothly.
    vec3 n = normalize(vWorldNormal);
    vec3 v = normalize(vViewDir);
    float ndv = abs(dot(n, v));
    float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 3.0);

    // Subtle cool-pale crown glass tint.
    vec3 glassTint = vec3(0.84, 0.92, 0.95);
    vec3 glintColor = vec3(1.0, 0.97, 0.90);

    // Thin edge bevel glint so the pane borders read sharply against the sky and stone.
    float ex = min(vPaneUv.x, 1.0 - vPaneUv.x);
    float ey = min(vPaneUv.y, 1.0 - vPaneUv.y);
    float edge = 1.0 - smoothstep(0.0, 0.018, min(ex, ey));

    // Gentle non-looping drift of the soft diagonal reflection streaks.
    float drift = 0.016 * sin(uTime * 0.23 + uStreakShift) + 0.008 * sin(uTime * 0.11 + uStreakShift * 2.1);

    // Crisp diagonal window-like reflection streaks across the tall panes (keeping the center clear).
    float diag = vPaneUv.x * 0.72 - vPaneUv.y * 0.26 + 0.22 + drift;
    float streakA = smoothstep(0.036, 0.0, abs(diag - 0.22)) * (0.55 + 0.45 * vPaneUv.y);
    float streakB = smoothstep(0.022, 0.0, abs(diag - 0.29)) * 0.55;
    float streakC = smoothstep(0.048, 0.0, abs(diag - 0.68)) * (0.4 + 0.4 * (1.0 - vPaneUv.y));
    float streaks = clamp(streakA * 0.14 + streakB * 0.08 + streakC * 0.09, 0.0, 0.24);

    // Keep the flat middle almost completely clear so falling objects and after-images stay crisp.
    float alpha = 0.022 + fresnel * 0.13 + edge * 0.28 + streaks;
    alpha = clamp(alpha, 0.0, 0.40);

    vec3 color = mix(glassTint, glintColor, clamp(edge * 0.72 + streaks * 3.0 + fresnel * 0.32, 0.0, 1.0));
    gl_FragColor = vec4(color, alpha);
  }
`;

/** Creates the glass pane shader material with zero depth writing. */
export function createChamberGlassMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uStreakShift: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: true,
  });
}

/** Updates the elapsed time uniform driving the subtle streak drift. */
export function updateChamberGlassTime(material: ShaderMaterial, seconds: number): void {
  const timeUniform = material.uniforms.uTime;
  if (timeUniform) timeUniform.value = seconds;
}
