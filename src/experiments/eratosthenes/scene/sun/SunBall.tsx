/**
 * The sun to take in the hand: a glowing ball in a wreath of brass rays, threaded on the arc. A soft light lies around it and
 * breathes slowly; both grow when the sun can be taken. No shadow: the light comes from it.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, ShaderMaterial, type BufferGeometry, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { sunPlace } from '../../layout';
import { prefersCalm, view } from '../hands/hands';
import { ANGLE_GOLD } from './gold';
import { BALL_RADIUS, createSpikes } from './sunShape';
import { useMoved } from './useMoved';

/** Radius of the soft light around the ball. */
const HALO = 1.45;
/** Seconds of one breath, and of one turn of the wreath. */
const BREATH_S = 7;
const TURN_S = 150;
/** The clock of the idle movement starts again after a whole number of breaths and turns. */
const LOOP_S = BREATH_S * TURN_S;

/** The ball: white-gold in the middle, deep amber at the edge, with the faint unevenness of beaten gold leaf. */
function createBallMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { glow: { value: 0 }, middle: { value: new Color('#fff8dc') }, body: { value: new Color('#ffd15a') }, limb: { value: new Color('#ee9415') } },
    vertexShader: /* glsl */ `
      varying vec3 seenNormal; varying vec3 toEye; varying vec3 at;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        seenNormal = normalMatrix * normal; toEye = -seen.xyz; at = normal;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform float glow; uniform vec3 middle; uniform vec3 body; uniform vec3 limb;
      varying vec3 seenNormal; varying vec3 toEye; varying vec3 at;
      void main() {
        float facing = clamp(dot(normalize(seenNormal), normalize(toEye)), 0.0, 1.0);
        float leaf = sin(at.x * 11.0 + 2.0 * sin(at.y * 7.0)) * sin(at.y * 9.0 + 2.0 * sin(at.z * 8.0)) * sin(at.z * 10.0 + 1.3);
        facing += leaf * 0.07;
        vec3 color = mix(limb, body, smoothstep(0.05, 0.55, facing));
        color = mix(color, middle, smoothstep(0.5, 1.0, facing + 0.25 * glow));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
}

/** The light around the ball, always turned to the camera. */
function createHaloMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { strength: { value: 0.5 }, tone: { value: new Color('#fff0c2') } },
    vertexShader: /* glsl */ `
      varying vec2 at;
      void main() {
        at = position.xy;
        vec4 seen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        seen.xy += position.xy * ${HALO.toFixed(2)};
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform float strength; uniform vec3 tone;
      varying vec2 at;
      void main() {
        float r = length(at);
        float soft = max(0.0, 1.0 - r);
        gl_FragColor = vec4(tone, strength * soft * soft * (3.0 - 2.0 * soft));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

/** Ball, wreath and light. */
export function SunBall() {
  const sun = useRef<Group>(null);
  const wreath = useRef<Mesh>(null);
  const ball = useRef<Mesh<BufferGeometry, ShaderMaterial>>(null);
  const halo = useRef<Mesh<BufferGeometry, ShaderMaterial>>(null);
  const brass = useRef<MeshStandardMaterial>(null);
  const time = useRef(0);
  const made = useMemo(() => ({ ball: createBallMaterial(), halo: createHaloMaterial(), spikes: createSpikes() }), []);
  useEffect(() => () => Object.values(made).forEach((part) => part.dispose()), [made]);
  const moved = useMoved();
  useFrame((_, deltaS) => {
    if (!sun.current || !wreath.current || !brass.current || !ball.current || !halo.current) return;
    if (moved()) sun.current.position.set(...sunPlace(view.sunAngleDeg));
    if (!prefersCalm()) time.current = (time.current + Math.min(deltaS, 0.1)) % LOOP_S;
    const glow = view.glow.sun;
    const breath = Math.sin((2 * Math.PI * time.current) / BREATH_S);
    sun.current.scale.setScalar(1 + 0.08 * glow);
    wreath.current.rotation.z = (2 * Math.PI * time.current) / TURN_S;
    brass.current.emissiveIntensity = 0.35 + 0.4 * glow;
    ball.current.material.uniforms.glow!.value = glow;
    halo.current.material.uniforms.strength!.value = 0.75 + 0.05 * breath + 0.2 * glow;
  });
  return (
    <group ref={sun} dispose={null}>
      <mesh ref={halo} material={made.halo} position-z={-0.4} renderOrder={-1} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>
      <mesh ref={ball} material={made.ball}><sphereGeometry args={[BALL_RADIUS, 48, 32]} /></mesh>
      <mesh ref={wreath} geometry={made.spikes}>
        <meshStandardMaterial ref={brass} {...MATERIALS.brass} color={PALETTE.highlight} emissive={ANGLE_GOLD.fill} />
      </mesh>
    </group>
  );
}
