/**
 * One angle as a thing to look at: a fan of amber glass at the point of a stick, between the stick and the ray, and below it the
 * shaded air: the thin triangle stick, ray, shadow. Both are opened by one number on the graphics card, so nothing is uploaded
 * per frame. The floor is at right angles to the stick, so the point of the floor at angle a lies height / cos(a) from the top.
 */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, ShaderMaterial } from 'three';
import { STICK, stickTop, type GroundPlace } from '../../layout';

const STEPS = 32;
const DEG_TO_RAD = Math.PI / 180;
/** Thickness of the glass towards the back. */
const THICKNESS = 0.07;
/** Below this angle there is nothing to see, degrees. */
const SMALLEST_DEG = 0.04;

/** Colours of a wedge. */
export interface WedgeLook { fill: string; glow: string; edge: string }

/**
 * Corners as (share of the angle, share of the radius, 0 front / 1 back). `solid` adds the curved rim and the side along the ray.
 */
export function createFanGeometry(solid: boolean): BufferGeometry {
  const corners: number[] = [];
  /** Two triangles between four corners. */
  const face = (a: number[], b: number[], c: number[], d: number[]) => corners.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < STEPS; i++) {
    const [t, u] = [i / STEPS, (i + 1) / STEPS];
    corners.push(0, 0, 0, u, 1, 0, t, 1, 0);
    if (solid) face([t, 1, 0], [u, 1, 0], [u, 1, 1], [t, 1, 1]);
  }
  if (solid) face([1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  return geometry;
}

const VERTEX = /* glsl */ `
  uniform float angle; uniform float reach;
  varying vec2 at; varying float back;
  void main() {
    float a = angle * position.x;
    #ifdef DOWN_TO_FLOOR
      float r = position.y * ${STICK.height.toFixed(3)} / cos(a);
    #else
      float r = position.y * reach;
    #endif
    at = vec2(-sin(a), -cos(a)) * r;
    back = position.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, -position.z * ${THICKNESS.toFixed(3)}, 1.0);
  }`;

/** The shaded air ends softly above the floor, so that it never tints the real shadow. Edges are measured in pixels, so they are equally clear on a phone and on a large window. */
const FRAGMENT = /* glsl */ `
  uniform float angle; uniform float reach; uniform float strength;
  uniform vec3 fill; uniform vec3 glow; uniform vec3 edge;
  varying vec2 at; varying float back;
  void main() {
    float pixel = max(length(fwidth(at)) * 0.7, 1e-5);
    #ifdef DOWN_TO_FLOOR
      gl_FragColor = vec4(fill, strength * smoothstep(0.08, 0.7, ${STICK.height.toFixed(3)} + at.y));
    #else
      float r = length(at);
      float inner = smoothstep(0.0, 1.0, r / reach);
      vec3 color = mix(glow, fill, inner);
      float toRim = (reach - r) / pixel;
      vec2 ray = vec2(-sin(angle), -cos(angle));
      float toRay = abs(at.x * ray.y - at.y * ray.x) / pixel;
      float line = max(1.0 - smoothstep(1.4, 2.6, toRim), 0.75 * (1.0 - smoothstep(0.6, 1.6, toRay)));
      line = max(line, step(0.01, back) * 0.55);
      gl_FragColor = vec4(mix(color, edge, line), strength * mix(1.0, 1.1, line));
      gl_FragColor.a = min(1.0, gl_FragColor.a);
    #endif
    #include <colorspace_fragment>
  }`;

/** Fan and shaded air of one stick. Share the two geometries between all wedges; `dispose` frees the materials only. */
export class Wedge {
  readonly group = new Group();
  private readonly fan: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly air: Mesh<BufferGeometry, ShaderMaterial>;

  /** `reach` is the radius of the fan, `z` its plane. */
  constructor(shapes: { fan: BufferGeometry; air: BufferGeometry }, look: WedgeLook, reach: number, private readonly z: number) {
    /** One of the two materials. */
    const material = (defines: Record<string, string>) => new ShaderMaterial({
      defines,
      uniforms: {
        angle: { value: 0 }, reach: { value: reach }, strength: { value: 0 },
        fill: { value: new Color(look.fill) }, glow: { value: new Color(look.glow) }, edge: { value: new Color(look.edge) },
      },
      vertexShader: VERTEX, fragmentShader: FRAGMENT, side: DoubleSide, transparent: true, depthWrite: false, toneMapped: false,
    });
    this.air = new Mesh(shapes.air, material({ DOWN_TO_FLOOR: '' }));
    this.fan = new Mesh(shapes.fan, material({}));
    this.air.renderOrder = 1;
    this.fan.renderOrder = 2;
    for (const mesh of [this.air, this.fan]) mesh.frustumCulled = false;
    this.group.add(this.air, this.fan);
  }

  /** Opens the wedge by `angleDeg` (negative: towards the south) at the point of the stick at `place`. Strengths are opacities. */
  update(place: GroundPlace, angleDeg: number, fan: number, air: number): void {
    this.group.visible = fan > 0.001 && Math.abs(angleDeg) > SMALLEST_DEG;
    if (!this.group.visible) return;
    const [x, y] = stickTop(place);
    this.group.position.set(x, y, this.z);
    this.group.rotation.z = place.tiltRad;
    for (const [mesh, strength] of [[this.fan, fan], [this.air, air]] as const) {
      mesh.material.uniforms.angle!.value = angleDeg * DEG_TO_RAD;
      mesh.material.uniforms.strength!.value = strength;
    }
  }

  /** Frees the materials. */
  dispose(): void {
    this.fan.material.dispose();
    this.air.material.dispose();
  }
}
