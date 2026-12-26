/**
 * Butterscotch Martian sky dome with atmospheric haze, soft sun glow, three layered
 * distant flat-topped mesa silhouettes, and a projected out-of-focus Martian plain
 * reaching smoothly down to the table edge with soft depth (mirroring Earth's SkyDome).
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { BackSide, Color, ShaderMaterial, Vector3, type Mesh } from 'three';
import { SUN_POSITION } from '../../../layout';
import { MARS_PALETTE } from './marsSurfaces';

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  vec4 clip = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
  gl_Position = vec4(clip.xy, clip.w * 0.9999, clip.w);
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vDirection;
uniform vec3 uHorizon, uLow, uMiddle, uTop, uSunGlow, uSun;
uniform vec3 uMesaFar, uMesaMid, uMesaNear;
uniform vec3 uPlainLight, uPlainMid, uPlainShade;
uniform float uOpacity;

/** Stepped flat-topped mesa profile along the horizon angle. */
float mesaProfile(float angle, float freq, float seed, float flatTop) {
  float wave = 0.55 * sin(angle * freq + seed)
             + 0.30 * sin(angle * (freq * 2.0 + 1.0) + seed * 2.3)
             + 0.15 * sin(angle * (freq * 4.0 - 1.0) + seed * 4.1);
  float plateau = smoothstep(-0.18, 0.24, wave);
  return mix(0.25 + 0.35 * wave, min(plateau, flatTop), 0.78);
}

void main() {
  vec3 dir = normalize(vDirection);
  float up = dir.y;
  float angle = atan(dir.z, dir.x);

  // Muted butterscotch-beige sky gradient matching the hand-made miniature mood.
  vec3 sky = mix(uHorizon, uLow, smoothstep(0.0, 0.16, up));
  sky = mix(sky, uMiddle, smoothstep(0.08, 0.36, up));
  sky = mix(sky, uTop, smoothstep(0.28, 0.88, up));

  // Soft Martian solar halo.
  float towardsSun = max(0.0, dot(dir, uSun));
  sky += uSunGlow * (0.20 * pow(towardsSun, 7.0) + 0.45 * pow(towardsSun, 85.0));

  vec3 color = sky;

  // Far hazy mesa layer (soft atmospheric fade at the foot, clean silhouette above).
  float hFar = 0.015 + 0.072 * mesaProfile(angle, 5.0, 0.8, 0.85);
  float cFar = 1.0 - smoothstep(hFar - 0.005, hFar + 0.005, up);
  vec3 farCol = mix(uMesaFar, uHorizon, 0.38 * smoothstep(0.0, 0.055, hFar - up));
  color = mix(color, farCol, cFar);

  // Mid mesa layer.
  float hMid = -0.004 + 0.058 * mesaProfile(angle, 7.0, 2.7, 0.76);
  float cMid = 1.0 - smoothstep(hMid - 0.004, hMid + 0.004, up);
  vec3 midCol = mix(uMesaMid, uMesaFar, 0.30 * smoothstep(0.0, 0.05, hMid - up));
  color = mix(color, midCol, cMid);

  // Near canyon silhouette layer softened smoothly into the plain haze below.
  float hNear = -0.022 + 0.044 * mesaProfile(angle, 9.0, 4.9, 0.7);
  float cNear = 1.0 - smoothstep(hNear - 0.006, hNear + 0.006, up);
  vec3 nearCol = mix(mix(uMesaNear, uMesaMid, 0.38), uMesaFar, 0.28 * smoothstep(0.0, 0.045, hNear - up));
  color = mix(color, nearCol, cNear);

  // Projected far Martian plain below the mesas, reaching the table's edge with soft depth (like Earth's fields).
  float below = max(-up, 0.0);
  vec2 plain = dir.xz / max(below, 0.022);
  float dunes = sin(plain.y * 0.65 + 1.4 * sin(plain.x * 0.22 + 0.5))
              * sin(plain.x * 0.44 + 1.1 * sin(plain.y * 0.28 + 1.2));
  float streaks = sin(plain.x * 0.30 - plain.y * 0.85 + 0.9 * sin(plain.x * 0.16));
  float patches = 0.5 + 0.32 * dunes + 0.18 * streaks;
  patches = mix(0.5, patches, smoothstep(0.015, 0.14, below));

  vec3 floorCol = mix(uPlainMid, uPlainLight, smoothstep(0.22, 0.78, patches));
  // Soft pale dusty haze near the foot of the mesas.
  floorCol = mix(mix(uMesaMid, uPlainLight, 0.45), floorCol, smoothstep(0.0, 0.14, below));
  // Gentle darkening down toward the walnut table edge for realistic depth.
  floorCol = mix(floorCol, uPlainShade, 0.86 * smoothstep(0.06, 0.42, below));
  color = mix(color, floorCol, smoothstep(0.008, 0.026, below));

  gl_FragColor = vec4(color, uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Dither hides 8-bit sky gradient banding.
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}
`;

export interface MarsSkyProps {
  /** Optional ref controlling sky opacity (0..1) during cross-fades. */
  opacityRef?: RefObject<number>;
  /** Optional renderOrder offset when layering over another sky dome during transitions. */
  renderOrderOffset?: number;
}

/** Infinite butterscotch sky dome with layered mesas and depth-shaded far plain. */
export function MarsSky({ opacityRef, renderOrderOffset = 0 }: MarsSkyProps = {}) {
  const meshRef = useRef<Mesh>(null);
  const material = useMemo(() => new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: BackSide,
    depthWrite: false,
    depthTest: true,
    transparent: false,
    uniforms: {
      uHorizon: { value: new Color(MARS_PALETTE.skyHorizon) },
      uLow: { value: new Color(MARS_PALETTE.skyLow) },
      uMiddle: { value: new Color(MARS_PALETTE.skyMiddle) },
      uTop: { value: new Color(MARS_PALETTE.skyTop) },
      uSunGlow: { value: new Color(MARS_PALETTE.skySun) },
      uSun: { value: new Vector3(...SUN_POSITION).normalize() },
      uMesaFar: { value: new Color(MARS_PALETTE.mesaFar) },
      uMesaMid: { value: new Color(MARS_PALETTE.mesaMid) },
      uMesaNear: { value: new Color(MARS_PALETTE.mesaNear) },
      uPlainLight: { value: new Color(MARS_PALETTE.plainLight) },
      uPlainMid: { value: new Color(MARS_PALETTE.plainMid) },
      uPlainShade: { value: new Color(MARS_PALETTE.plainShade) },
      uOpacity: { value: 1 },
    },
  }), []);
  const matRef = useRef<ShaderMaterial | null>(null);
  useEffect(() => {
    matRef.current = material;
    return () => material.dispose();
  }, [material]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    const opacity = opacityRef?.current ?? 1;
    if (meshRef.current) meshRef.current.visible = opacity > 0.004;
    const fading = opacity < 0.999;
    mat.uniforms.uOpacity!.value = opacity;
    if (mat.transparent !== fading) {
      mat.transparent = fading;
      mat.needsUpdate = true;
    }
  });

  return (
    <mesh ref={meshRef} name="mars-sky" material={material} renderOrder={-990 + renderOrderOffset} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 24]} />
    </mesh>
  );
}
