/**
 * Bakes procedural textures on the graphics card, once per renderer. Much faster than painting pixels in JavaScript,
 * nothing to download, and the finished textures cost no more than ordinary images.
 */
import {
  Color, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, OrthographicCamera, PlaneGeometry, RepeatWrapping, Scene,
  ShaderMaterial, SRGBColorSpace, Vector2, WebGLRenderTarget, type IUniform, type Texture, type WebGLRenderer,
} from 'three';
import { NOISE_GLSL } from './noise';

/** Description of one procedural surface. */
export interface SurfaceSpec {
  /** Unique name; the results are remembered under it. */
  readonly name: string;
  readonly width: number;
  readonly height: number;
  /**
   * GLSL that defines `Surface surface(vec2 uv)` with fields `color` (linear), `height` (in uv-independent units), `roughness`.
   * It can use everything in NOISE_GLSL. To tile, it must repeat over uv 0..1.
   */
  readonly glsl: string;
  /** Named colours (sRGB hex) that become `uniform vec3`. */
  readonly colors?: Readonly<Record<string, string>>;
  /** Other uniforms, declared by `glsl` itself. */
  readonly uniforms?: Readonly<Record<string, IUniform>>;
  /** Size of the baked area in scene units; gives bumps their true slope. */
  readonly size: readonly [number, number];
}

/** What can be baked: colour, bumps, or roughness (green channel, as three.js expects). */
export type SurfaceOutput = 'map' | 'normalMap' | 'roughnessMap';

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** What each pass writes. */
const OUTPUTS = {
  map: 'gl_FragColor = vec4(surface(vUv).color, 1.0);',
  roughnessMap: 'gl_FragColor = vec4(1.0, surface(vUv).roughness, 0.0, 1.0);',
  normalMap: `
    vec2 texel = 1.0 / uResolution;
    float here = surface(vUv).height;
    float dx = surface(vUv + vec2(texel.x, 0.0)).height - here;
    float dy = surface(vUv + vec2(0.0, texel.y)).height - here;
    vec3 normal = normalize(vec3(-dx / (texel.x * uSize.x), -dy / (texel.y * uSize.y), 1.0));
    gl_FragColor = vec4(normal * 0.5 + 0.5, 1.0);`,
} as const satisfies Record<SurfaceOutput, string>;

/** Finished textures per renderer; they are freed together with the renderer. */
const cache = new WeakMap<WebGLRenderer, Map<string, Texture>>();

/** Draws one pass of a surface into a new texture with mipmaps. */
function bakePass(gl: WebGLRenderer, spec: SurfaceSpec, output: SurfaceOutput): Texture {
  const colors = Object.entries(spec.colors ?? {});
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec2 uResolution;
      uniform vec2 uSize;
      ${colors.map(([name]) => `uniform vec3 ${name};`).join('\n')}
      ${NOISE_GLSL}
      struct Surface { vec3 color; float height; float roughness; };
      ${spec.glsl}
      void main() { ${OUTPUTS[output]} }`,
    uniforms: {
      uResolution: { value: new Vector2(spec.width, spec.height) },
      uSize: { value: new Vector2(...spec.size) },
      ...Object.fromEntries(colors.map(([name, hex]) => [name, { value: new Color(hex) }])),
      ...spec.uniforms,
    },
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  const target = new WebGLRenderTarget(spec.width, spec.height, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
    anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()),
    colorSpace: output === 'map' ? SRGBColorSpace : NoColorSpace,
  });
  target.texture.name = `${spec.name}.${output}`;

  const scene = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const previous = gl.getRenderTarget();
  gl.setRenderTarget(target);
  gl.render(scene, new OrthographicCamera());
  gl.setRenderTarget(previous);
  quad.geometry.dispose();
  material.dispose();
  return target.texture;
}

/** Returns one texture of a surface, baking it the first time it is asked for with this renderer. Do not dispose it: it is shared. */
export function bakeSurface(gl: WebGLRenderer, spec: SurfaceSpec, output: SurfaceOutput): Texture {
  const textures = cache.get(gl) ?? new Map<string, Texture>();
  cache.set(gl, textures);
  const key = `${spec.name}.${output}`;
  let texture = textures.get(key);
  if (!texture) textures.set(key, (texture = bakePass(gl, spec, output)));
  return texture;
}
