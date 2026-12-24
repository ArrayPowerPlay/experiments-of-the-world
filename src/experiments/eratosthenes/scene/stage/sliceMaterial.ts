/**
 * The golden slices: thin pieces of amber laid on the cut of the Earth, all in one draw call. Places come from `poseSlices` as an
 * array for the graphics card, so nothing is uploaded but a few numbers. Same gold as the angle at Alexandria's stick: unlit.
 */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial } from 'three';
import { ANGLE_GOLD } from '../sun/gold';
import { SLICE } from './discShape';
import { MAX_SLICES, POSE_SIZE } from './slices';

/** Pieces of one arc: 12 degrees at most, so 6 are round enough. */
const STEPS = 6;
const THICKNESS = 0.05;
/** How far a copy is lifted while it swings to its place. */
const LIFT = 0.34;

/** Corners as (share of the width, 0 inner / 1 outer end, 0 front / 1 back) and the number of the slice. */
export function createSliceGeometry(): BufferGeometry {
  const corners: number[] = [];
  /** Two triangles between four corners. */
  const face = (a: number[], b: number[], c: number[], d: number[]) => corners.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < STEPS; i++) {
    const [t, u] = [i / STEPS, (i + 1) / STEPS];
    face([t, 0, 0], [u, 0, 0], [u, 1, 0], [t, 1, 0]);
    face([t, 1, 0], [u, 1, 0], [u, 1, 1], [t, 1, 1]);
  }
  for (const side of [0, 1]) face([side, 0, 0], [side, 1, 0], [side, 1, 1], [side, 0, 1]);
  const perSlice = corners.length / 3;
  const positions = new Float32Array(corners.length * MAX_SLICES);
  const numbers = new Float32Array(perSlice * MAX_SLICES);
  for (let slice = 0; slice < MAX_SLICES; slice++) {
    positions.set(corners, slice * corners.length);
    numbers.fill(slice, slice * perSlice, (slice + 1) * perSlice);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('number', new BufferAttribute(numbers, 1));
  return geometry;
}

const VERTEX = /* glsl */ `
  attribute float number;
  uniform vec3 pose[${MAX_SLICES}]; uniform float grown;
  varying vec2 at; varying vec3 share; varying float sliceWidth; varying float slice; varying float lifted;
  void main() {
    vec3 mine = pose[int(number + 0.5)];
    // The first slice grows from the ground inwards.
    float inner = number < 0.5 ? mix(${SLICE.outer.toFixed(3)}, ${SLICE.inner.toFixed(3)}, grown) : ${SLICE.inner.toFixed(3)};
    float r = mix(inner, ${SLICE.outer.toFixed(3)}, position.y);
    float a = mine.x + mine.y * position.x;
    at = vec2(-sin(a), cos(a)) * r;
    share = position; sliceWidth = mine.y; slice = number; lifted = mine.z;
    float z = ${SLICE.z.toFixed(3)} + ${THICKNESS.toFixed(3)} * (1.0 - position.z) + ${LIFT.toFixed(2)} * mine.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, z, 1.0);
  }`;

const FRAGMENT = /* glsl */ `
  uniform vec3 fill; uniform vec3 glow; uniform vec3 edge; uniform float wave; uniform float grown;
  varying vec2 at; varying vec3 share; varying float sliceWidth; varying float slice; varying float lifted;
  void main() {
    if (sliceWidth <= 0.0) discard;
    float pixel = max(length(fwidth(at)) * 0.7, 1e-5);
    float r = length(at);
    float wide = sliceWidth * r / pixel;
    float north = (1.0 - share.x) * wide;
    float south = share.x * wide;
    float rim = (${SLICE.outer.toFixed(3)} - r) / pixel;
    float first = 1.0 - step(0.5, slice);
    // Amber: bright in the middle of the Earth, deeper towards the ground; neighbours differ a little, like cut pieces.
    vec3 color = mix(glow, fill, smoothstep(${SLICE.inner.toFixed(3)} - 0.2, ${(SLICE.outer * 0.8).toFixed(3)}, r));
    color *= mix(0.95 + 0.04 * mod(slice, 2.0), 1.05, first);
    color = mix(color, glow, 0.6 * lifted);
    // The rock of the Earth shows through the copies; the first slice, the measured one, is solid.
    // Cut edges: light on the upper one, dark on the other. On small screens they thin out instead of covering the gold.
    float fine = max(clamp(wide / 9.0, 0.25, 1.0), first);
    color = mix(color, glow, 0.8 * fine * (1.0 - smoothstep(0.8, 2.4, south)));
    color = mix(color, edge, 0.72 * fine * (1.0 - smoothstep(0.5, 1.5, north)));
    color = mix(color, edge, 0.65 * (1.0 - smoothstep(0.8, 1.8, rim)));
    color = mix(color, edge * 1.4, 0.7 * step(0.01, share.z));
    // One soft gleam goes round when the circle is closed.
    float turn = fract(atan(-at.x, at.y) / 6.2831853 + 1.0);
    float gleam = exp(-pow((turn - wave) * 13.0, 2.0));
    color = mix(color, vec3(1.0, 0.9, 0.55), 0.75 * gleam);
    gl_FragColor = vec4(color, mix(0.78, 1.0, max(first, lifted)));
    #include <colorspace_fragment>
  }`;

/** The material; write `pose`, `grown` and `wave` (0..1 around the circle, far outside = no gleam). */
export function createSliceMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      pose: { value: new Float32Array(MAX_SLICES * POSE_SIZE) }, grown: { value: 0 }, wave: { value: -1 },
      fill: { value: new Color(ANGLE_GOLD.fill) }, glow: { value: new Color(ANGLE_GOLD.glow) }, edge: { value: new Color(ANGLE_GOLD.edge) },
    },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, side: DoubleSide, transparent: true, toneMapped: false,
  });
}
