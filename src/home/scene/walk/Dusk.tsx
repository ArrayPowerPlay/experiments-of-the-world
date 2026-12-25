/**
 * Keeps the light on the middle of the row: whatever stands to the side lies in a soft warm shade, and brightens as it comes to the
 * middle or when a pointer rests on it. One rectangle over the finished picture, drawn only where something solid is, so the
 * sky stays as it is. No material of a diorama has to know about it.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Color, CustomBlending, GreaterDepth, Matrix4, ShaderMaterial, SrcColorFactor, Vector3, ZeroFactor, type Camera } from 'three';
import { createSpring, stepSpring } from '../../../scene/motion/spring';
import { stopX } from '../../layout';
import { useSession, type HomeSession } from './session';

/** Colour that remains in the shade (share of red, green and blue on the screen), and where it begins and is complete, units from the middle. */
const SHADE = new Color(0.56, 0.5, 0.5);
const FROM = 10.5;
const FULL = 22;
/** Half width of the brighter place under the pointer. */
const LIT_HALF = 15;
/** How much of the shade the pointer takes away, and how softly. */
const LIT = 0.7;
const LIT_SMOOTH_S = 0.25;

const VERTEX = /* glsl */ `
uniform mat4 uUnproject;
uniform vec3 uCamera;
varying vec3 vSight;
void main() {
  vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
  vSight = far.xyz / far.w - uCamera;
  // Almost at the far limit: "farther than the picture" is then true for everything but the sky.
  gl_Position = vec4(position.xy, 0.99998, 1.0);
}
`;
const FRAGMENT = /* glsl */ `
uniform vec3 uShade, uCamera;
uniform float uMiddle, uStrength, uLit, uLitX;
varying vec3 vSight;
void main() {
  // Where the line of sight passes the middle line of the row.
  float x = uCamera.x - vSight.x * uCamera.z / min(vSight.z, -0.001);
  float shade = smoothstep(${FROM.toFixed(1)}, ${FULL.toFixed(1)}, abs(x - uMiddle)) * uStrength;
  shade *= 1.0 - uLit * (1.0 - smoothstep(${(LIT_HALF - 5).toFixed(1)}, ${LIT_HALF.toFixed(1)}, abs(x - uLitX)));
  gl_FragColor = vec4(mix(vec3(1.0), uShade, shade), 1.0);
}
`;

/** One triangle that covers the screen. */
function coverScreen(): BufferGeometry {
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
}

/** The shade with its shape, material and moving numbers. */
class Shade {
  readonly shape = coverScreen();
  private readonly uniforms = {
    uUnproject: { value: new Matrix4() }, uCamera: { value: new Vector3() }, uShade: { value: SHADE },
    uMiddle: { value: 0 }, uStrength: { value: 1 }, uLit: { value: 0 }, uLitX: { value: 0 },
  };
  readonly material = new ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: this.uniforms, transparent: true, depthWrite: false, depthFunc: GreaterDepth,
    blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor, toneMapped: false,
  });
  private readonly lit = createSpring(0);

  /** One frame: follows the camera, the middle of the row and the pointer. */
  update(camera: Camera, session: HomeSession, deltaS: number): void {
    const { uUnproject, uCamera, uMiddle, uStrength, uLit, uLitX } = this.uniforms;
    const { hoveredStop } = session;
    camera.updateMatrixWorld();
    uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    uCamera.value.copy(camera.position);
    uMiddle.value = session.middleX;
    uStrength.value = 1 - session.journey.flight;
    // The brighter place goes out where it was before it appears somewhere else.
    if (hoveredStop >= 0 && this.lit.value < 0.05) uLitX.value = stopX(hoveredStop);
    const isHere = hoveredStop >= 0 && uLitX.value === stopX(hoveredStop);
    uLit.value = LIT * stepSpring(this.lit, isHere ? 1 : 0, LIT_SMOOTH_S, deltaS);
  }

  /** Frees the memory of the graphics card. */
  dispose(): void {
    this.shape.dispose();
    this.material.dispose();
  }
}

/** The shade at both sides of the middle. */
export function Dusk() {
  const session = useSession();
  const shade = useMemo(() => new Shade(), []);
  useEffect(() => () => shade.dispose(), [shade]);
  useFrame(({ camera }, delta) => shade.update(camera, session, Math.min(delta, 0.1)), -40);
  return <mesh geometry={shade.shape} material={shade.material} frustumCulled={false} renderOrder={1000} />;
}
