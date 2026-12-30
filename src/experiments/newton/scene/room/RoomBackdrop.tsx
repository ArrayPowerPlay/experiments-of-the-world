/**
 * Painted studio backdrop for Newton's 1666 room: a late, dusky warm English sky over soft
 * hazy hills and blurred garden trees, built with the same camera-centred shader dome approach
 * as `src/scene/SkyDome.tsx`. Never pure grey or black; keeps the wooden table in the same
 * hand-made miniature world as the other lessons.
 */
import { useEffect, useMemo } from 'react';
import { BackSide, Color, ShaderMaterial, Vector3 } from 'three';

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = (projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0)).xyww;
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vDirection;
uniform vec3 uHorizon, uLow, uMiddle, uTop, uSunGlow, uSun;
uniform vec3 uHills[4];
uniform vec3 uFieldLight, uField, uFieldShade, uTree;
uniform float uBrightness;

float ridge(float angle, float seed) {
  return 0.5 * sin(angle * 3.0 + seed * 2.1) + 0.3 * sin(angle * 7.0 + seed * 4.7) + 0.2 * sin(angle * 13.0 + seed * 9.1);
}

float hedge(float angle, float seed) {
  float bumps = abs(sin(angle * 19.0 + seed)) * 0.5 + abs(sin(angle * 37.0 + seed * 2.5)) * 0.3 + abs(sin(angle * 61.0 + seed * 6.0)) * 0.2;
  float gaps = smoothstep(-0.45, 0.72, sin(angle * 5.0 + seed) + 0.55 * sin(angle * 9.0 + seed * 2.0));
  return bumps * gaps + 0.75 * (gaps - 1.0);
}

void main() {
  vec3 direction = normalize(vDirection);
  float up = direction.y;
  float angle = atan(direction.z, direction.x);

  // Late dusky warm gradient: amber-apricot horizon fading through warm rose-taupe into twilight plum-slate.
  vec3 sky = mix(uHorizon, uLow, smoothstep(0.0, 0.14, up));
  sky = mix(sky, uMiddle, smoothstep(0.03, 0.28, up));
  sky = mix(sky, uTop, smoothstep(0.22, 0.78, up));
  float towardsSun = max(0.0, dot(direction, uSun));
  sky += uSunGlow * (0.28 * pow(towardsSun, 5.0) + 0.45 * pow(towardsSun, 36.0));
  vec3 color = sky;

  // Soft hazy hills along the horizon, echoing the painted miniature surroundings of the other lessons.
  for (int i = 3; i >= 0; i--) {
    float n = float(i);
    float top = 0.015 + 0.025 * n + (0.013 + 0.008 * n) * ridge(angle, n + 2.0);
    float cover = 1.0 - smoothstep(top - 0.009, top + 0.009, up);
    vec3 hill = mix(uHills[i], uHorizon, 0.32 * smoothstep(0.035, -0.025, up - top + 0.03));
    color = mix(color, hill, cover);
  }

  // Warm shadowed meadow below the horizon so the wooden table rests in a soft dusk world.
  float below = max(-up, 0.0);
  vec2 plain = direction.xz / max(below, 0.02);
  float patches = sin(plain.x * 0.55 + 1.2 * sin(plain.y * 0.28)) * sin(plain.y * 0.48 + 1.0 * sin(plain.x * 0.22 + 0.9));
  patches = 0.5 + 0.5 * patches * smoothstep(0.02, 0.12, below);
  vec3 field = mix(uField, uFieldLight, smoothstep(0.2, 0.8, patches));
  field = mix(mix(uHills[1], uFieldLight, 0.45), field, smoothstep(0.0, 0.18, below));
  field = mix(field, uFieldShade, 0.88 * smoothstep(0.05, 0.44, below));
  color = mix(color, field, smoothstep(-0.004, 0.014, below));

  // Distant blurred garden trees softened by twilight haze.
  float far = 0.006 + 0.024 * hedge(angle, 1.4);
  color = mix(color, mix(uTree, uHills[1], 0.55), 0.78 * (1.0 - smoothstep(far - 0.008, far + 0.008, up)) * smoothstep(-0.024, -0.008, up));
  float near = -0.022 + 0.034 * hedge(angle + 1.9, 5.2);
  color = mix(color, mix(uTree, uHills[0], 0.2), 0.86 * (1.0 - smoothstep(near - 0.01, near + 0.01, up)) * smoothstep(-0.062, -0.032, up));

  gl_FragColor = vec4(color * uBrightness, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}
`;

export interface RoomBackdropProps {
  /** World-space sun direction vector used to place the warm low twilight glow. */
  sun: readonly [number, number, number];
}

/** Dusk-warm painted studio dome drawn first behind the Newton diorama. */
export function RoomBackdrop({ sun }: RoomBackdropProps) {
  const [x, y, z] = sun;
  const material = useMemo(() => new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uHorizon: { value: new Color('#c98f61') },
      uLow: { value: new Color('#a8725a') },
      uMiddle: { value: new Color('#645055') },
      uTop: { value: new Color('#3c3543') },
      uSunGlow: { value: new Color('#ffd9a0') },
      uHills: {
        value: [
          new Color('#4d4039'),
          new Color('#695248'),
          new Color('#8a6856'),
          new Color('#a87c60'),
        ],
      },
      uFieldLight: { value: new Color('#7a5b42') },
      uField: { value: new Color('#584334') },
      uFieldShade: { value: new Color('#33251d') },
      uTree: { value: new Color('#3c352d') },
      uSun: { value: new Vector3(x, y, z).normalize() },
      uBrightness: { value: 1.0 },
    },
  }), [x, y, z]);

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh name="room-backdrop" renderOrder={-1000} frustumCulled={false} material={material}>
      <sphereGeometry args={[1, 32, 24]} />
    </mesh>
  );
}
