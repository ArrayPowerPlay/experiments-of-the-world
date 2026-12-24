/**
 * How everything imagined on the back stage is drawn: see-through brown glass with a dark rim, unlit, in the sepia of the flat
 * world's guess at the third city. Light and shade are painted in, so that things keep their volume though one sees through them.
 */
import { Color, LineBasicMaterial, ShaderMaterial, type Side, FrontSide } from 'three';
import { GUESS_SEPIA } from '../sun/gold';

/** What a material of glass does besides being brown. */
export interface GlassOptions {
  opacity: number;
  /** Another brown than that of the guess. */
  fill?: string;
  side?: Side;
  /** Engraved slanting lines on faces that look to the front. */
  hatched?: boolean;
  /** A sector: its corners are shares of `angle` and `reach`. */
  sector?: boolean;
}

/** Creates one material; `uniforms.presence` 0..1 fades it. */
export function createGlass({ opacity, fill = GUESS_SEPIA.fill, side = FrontSide, hatched = false, sector = false }: GlassOptions): ShaderMaterial {
  return new ShaderMaterial({
    defines: { ...(hatched ? { HATCHED: '' } : {}), ...(sector ? { SECTOR: '' } : {}) },
    uniforms: {
      presence: { value: 1 }, opacity: { value: opacity }, angle: { value: 0 }, reach: { value: 1 },
      fill: { value: new Color(fill) }, edge: { value: new Color(GUESS_SEPIA.edge) }, light: { value: new Color('#e2b27c') },
    },
    vertexShader: /* glsl */ `
      uniform float angle; uniform float reach;
      varying vec3 seen; varying vec3 seenNormal; varying vec3 at; varying vec3 own;
      void main() {
        at = position; own = normal;
        #ifdef SECTOR
          at = vec3(sin(angle * position.x) * position.y, cos(angle * position.x) * position.y, 0.0) * reach;
          own = vec3(0.0, 0.0, 1.0);
        #endif
        vec4 place = modelViewMatrix * vec4(at, 1.0);
        seen = -place.xyz; seenNormal = normalMatrix * own;
        gl_Position = projectionMatrix * place;
      }`,
    fragmentShader: /* glsl */ `
      uniform float presence; uniform float opacity; uniform float reach; uniform float angle;
      uniform vec3 fill; uniform vec3 edge; uniform vec3 light;
      varying vec3 seen; varying vec3 seenNormal; varying vec3 at; varying vec3 own;
      void main() {
        float strength = opacity;
        #ifdef SECTOR
          float pixel = max(length(fwidth(at.xy)) * 0.7, 1e-5);
          float r = length(at.xy);
          vec2 ray = vec2(sin(angle), cos(angle));
          float line = max(1.0 - smoothstep(0.7, 1.7, (reach - r) / pixel), 1.0 - smoothstep(0.4, 1.4, abs(at.x * ray.y - at.y * ray.x) / pixel));
          vec3 color = mix(fill, edge, line);
          strength *= mix(1.0, 1.5, line);
        #else
          vec3 n = normalize(seenNormal);
          float facing = abs(dot(n, normalize(seen)));
          float lit = 0.5 + 0.5 * dot(n, normalize(vec3(0.45, 0.8, 0.4)));
          vec3 color = mix(mix(edge, fill, 0.55), fill, smoothstep(0.1, 0.6, lit));
          color = mix(color, light, 0.7 * smoothstep(0.62, 0.95, lit));
          float rim = pow(1.0 - facing, 3.0);
          color = mix(color, edge, 0.8 * rim);
          strength *= 1.0 + 0.5 * rim;
          #ifdef HATCHED
            float lines = abs(fract((at.x + at.y * 0.8) * 5.0) - 0.5) * 2.0;
            float width = fwidth((at.x + at.y * 0.8) * 5.0) * 2.0;
            color = mix(color, edge, 0.45 * step(0.7, own.z) * smoothstep(0.86 - width, 0.86 + width, lines));
          #endif
        #endif
        gl_FragColor = vec4(color, min(1.0, strength) * presence);
        #include <colorspace_fragment>
      }`,
    side, transparent: true, depthWrite: false, toneMapped: false,
  });
}

/** Ink for outlines one pixel wide. */
export function createInkLine(opacity: number): LineBasicMaterial {
  return new LineBasicMaterial({ color: GUESS_SEPIA.edge, transparent: true, opacity, depthWrite: false, toneMapped: false });
}
