/**
 * Materials drawn by small shaders: soft round dust puffs that are lit like little balls of haze, and the flat dust ring.
 * Both use the scene's tone mapping, so dust sits in the same light as everything else.
 */
import { Color, DoubleSide, ShaderMaterial, Vector3, Vector4 } from 'three';
import { LIGHT, PALETTE } from '../../../../scene/look';
import { SUN_POSITION } from '../../layout';

/** Smooth random noise shared by both shaders. */
const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }
`;

/** Colour of dust in full sun and on its shaded side. */
function dustColours(): { lit: Color; shade: Color } {
  const lit = new Color(PALETTE.dust).lerp(new Color(PALETTE.stoneLight), 0.7).multiply(new Color(LIGHT.sunColor).lerp(new Color('#ffffff'), 0.45)).multiplyScalar(1.3);
  const shade = new Color(PALETTE.pavingDark).lerp(new Color(LIGHT.skyColor), 0.35).multiplyScalar(0.72);
  return { lit, shade };
}

/**
 * Puffs always face the camera. Per puff: `aPlace` (x, y, z, size) and `aLook` (opacity, seed).
 * They thin out towards the ground, and in front of the two balls in `uBalls` (middle, radius), instead of being cut off:
 * a flat puff would otherwise leave a hard circle on the ball.
 */
export function createPuffMaterial(): ShaderMaterial {
  const { lit, shade } = dustColours();
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uLit: { value: lit }, uShade: { value: shade }, uSun: { value: new Vector3(...SUN_POSITION).normalize() }, uBalls: { value: [new Vector4(), new Vector4()] } },
    vertexShader: /* glsl */ `
      attribute vec4 aPlace;
      attribute vec2 aLook;
      varying vec2 vAt;
      varying vec2 vLook;
      varying float vHeight;
      varying vec3 vWorld;
      void main() {
        vAt = position.xy * 2.0;
        vLook = aLook;
        vec4 centre = modelMatrix * vec4(aPlace.xyz, 1.0);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 world = centre.xyz + (right * position.x + up * position.y) * 2.0 * aPlace.w;
        vWorld = world;
        vHeight = world.y / max(aPlace.w, 0.001);
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uSun;
      uniform vec4 uBalls[2];
      varying vec2 vAt; varying vec2 vLook; varying float vHeight; varying vec3 vWorld;
      ${NOISE}
      // 1 = free, falling softly to 0 where this point of the puff reaches the surface of the ball behind it.
      float clearOf(vec4 ball) {
        vec3 ray = vWorld - cameraPosition;
        float far = length(ray);
        ray /= far;
        vec3 from = cameraPosition - ball.xyz;
        float along = dot(from, ray);
        float inside = along * along - dot(from, from) + ball.w * ball.w;
        if (ball.w <= 0.0 || inside <= 0.0) return 1.0;
        return smoothstep(0.0, 0.35, -along - sqrt(inside) - far);
      }
      void main() {
        float shape = cloud(vAt * 1.5 + vLook.y * 37.0);
        float edge = length(vAt) + (shape - 0.5) * 0.75;
        float density = smoothstep(0.95, 0.1, edge) * (0.45 + 0.8 * shape) * smoothstep(0.0, 0.45, vHeight);
        float alpha = density * vLook.x * clearOf(uBalls[0]) * clearOf(uBalls[1]);
        if (alpha < 0.004) discard;
        vec3 sun = (viewMatrix * vec4(uSun, 0.0)).xyz;
        vec3 bulge = normalize(vec3(vAt + (shape - 0.5) * 0.6, 0.75));
        float light = smoothstep(-0.35, 0.95, dot(bulge, sun));
        gl_FragColor = vec4(mix(uShade, uLit, light), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** The ring: a flat disc whose radius 0..1 carries a soft uneven band. Uniform `uAlpha` is its opacity. */
export function createRingMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uLit: { value: dustColours().lit }, uAlpha: { value: 0 }, uSeed: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLit; uniform float uAlpha; uniform float uSeed;
      varying vec2 vAt;
      ${NOISE}
      void main() {
        float r = length(vAt);
        vec2 around = vAt / max(r, 0.001);
        float uneven = cloud(around * 3.0 + uSeed) * 0.14;
        float band = smoothstep(0.35, 0.82, r + uneven) * smoothstep(1.0, 0.84, r + uneven * 0.6);
        float alpha = band * uAlpha * (0.45 + 0.75 * cloud(vAt * 5.0 + uSeed));
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uLit, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
