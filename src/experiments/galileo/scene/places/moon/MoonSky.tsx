/**
 * Softly painted Moon studio backdrop: a deep indigo-charcoal sky dome (never harsh pure black),
 * a quiet scatter of warm pale stars, and a small blue Earth that slowly turns.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  BackSide,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Group,
  type MeshStandardMaterial,
} from 'three';
import { createRandom } from '../../../../../scene/random';
import { bakeSurface } from '../../../../../scene/textures/bakeSurface';
import { EARTH_SURFACE, MOON_COLORS } from './moonSurfaces';

export interface MoonSkyProps {
  /** Fixed simulation time in seconds for deterministic screenshots and tests. */
  atSeconds?: number;
  /** True on narrow screens to keep geometry light. */
  compact?: boolean;
  /** Optional ref controlling sky opacity (0..1) during cross-fades; never squashes the dome or Earth. */
  opacityRef?: RefObject<number>;
  /** Optional ref controlling stars and small Earth opacity independently (e.g. fading Earth out during Moon -> Mars). */
  planetOpacityRef?: RefObject<number>;
  /** Optional renderOrder offset when layering over another sky dome during transitions. */
  renderOrderOffset?: number;
}

/** Position of the small blue Earth, framed upper-left, clear of the tool tray (x <= 392, y <= 183) and the mast. */
const EARTH_POSITION: readonly [number, number, number] = [-13.5, 17.6, -45];
/** On upright phones the title and the language button cover the top of the sky, so it stands lower. */
const EARTH_POSITION_COMPACT: readonly [number, number, number] = [-15.5, 11.4, -45];
const EARTH_RADIUS = 1.65;
/** Slow Earth rotation speed (radians per second) so the movement feels calm and alive. */
const EARTH_TURN_SPEED = 0.045;

/** Builds a softly painted studio gradient dome shader material. */
function createBackdropMaterial(earthAt: readonly [number, number, number]): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    depthTest: true,
    transparent: false,
    uniforms: {
      uZenith: { value: new Color(MOON_COLORS.skyZenith) },
      uMid: { value: new Color(MOON_COLORS.skyMid) },
      uHorizon: { value: new Color(MOON_COLORS.skyHorizon) },
      uOpacity: { value: 1 },
      uEarthDir: { value: new Vector3(...earthAt).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 clip = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
        gl_Position = vec4(clip.xy, clip.w * 0.9999, clip.w);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith, uMid, uHorizon, uEarthDir;
      uniform float uOpacity;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -0.2, 1.0);
        // Softly painted brush gradient: slate-blue near the horizon rising to deep studio indigo.
        float lowBand = smoothstep(-0.1, 0.25, h);
        float upperBand = smoothstep(0.18, 0.82, h);
        vec3 col = mix(uHorizon, uMid, lowBand);
        col = mix(col, uZenith, upperBand);
        // Subtle painted brush mottle so the backdrop feels hand-brushed, never a flat void.
        float mottle = sin(vDir.x * 5.2 + vDir.z * 3.1) * cos(vDir.y * 6.4 - vDir.x * 2.7);
        col *= 1.0 + 0.08 * mottle;
        // Very gentle painted glow behind the Earth.
        float earthGlow = exp(-pow(length(vDir - uEarthDir) * 5.5, 2.0));
        col += vec3(0.05, 0.08, 0.14) * earthGlow;
        gl_FragColor = vec4(col, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Builds a quiet seeded scatter of warm pale stars on the upper sky sphere. */
function createStarField(compact: boolean): { geometry: BufferGeometry; material: PointsMaterial } {
  const rng = createRandom(20010720);
  const count = compact ? 110 : 220;
  const positions: number[] = [];
  const colors: number[] = [];
  const c = new Color();

  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    // Concentrate stars softly above the horizon.
    const phi = Math.acos(0.06 + rng() * 0.94);
    const radius = 84 + rng() * 14;
    positions.push(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta),
    );
    // Mix warm cream and pale ivory tints so stars look hand-dotted, not sterile.
    const warmth = rng();
    const brightness = 0.42 + rng() * 0.56;
    c.setRGB(
      brightness * (0.99 + 0.01 * warmth),
      brightness * (0.93 + 0.05 * warmth),
      brightness * (0.78 + 0.2 * (1 - warmth)),
    );
    colors.push(c.r, c.g, c.b);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));

  const material = new PointsMaterial({
    size: compact ? 1.8 : 2.1,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  return { geometry, material };
}

/** Renders the softly painted sky dome, warm stars, and slowly turning small blue Earth. */
export function MoonSky({ atSeconds, compact = false, opacityRef, planetOpacityRef, renderOrderOffset = 0 }: MoonSkyProps) {
  const gl = useThree((state) => state.gl);
  const earthAt = compact ? EARTH_POSITION_COMPACT : EARTH_POSITION;
  const earthRef = useRef<Mesh>(null);
  const earthGroupRef = useRef<Group>(null);
  const earthMatRef = useRef<MeshStandardMaterial>(null);
  const groupRef = useRef<Group>(null);
  const elapsedRef = useRef(0);

  const earthMap = useMemo(() => bakeSurface(gl, EARTH_SURFACE, 'map'), [gl]);

  const resources = useMemo(() => {
    const domeGeo = new SphereGeometry(1, 28, 18);
    const domeMat = createBackdropMaterial(earthAt);
    const stars = createStarField(compact);
    const earthGeo = new SphereGeometry(EARTH_RADIUS, compact ? 24 : 36, compact ? 16 : 24);
    const haloGeo = new SphereGeometry(EARTH_RADIUS * 1.38, compact ? 20 : 28, compact ? 14 : 20);
    const haloMat = new ShaderMaterial({
      side: BackSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new Color(MOON_COLORS.earthRim) },
        uOpacity: { value: 1 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          // Brightest near the limb of Earth and smoothly fading to 0 at the outer boundary (no glass-bubble edge).
          float glow = pow(clamp(dot(-vNormal, vView), 0.0, 1.0), 3.4);
          gl_FragColor = vec4(uColor, glow * 0.58 * uOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    return { domeGeo, domeMat, stars, earthGeo, haloGeo, haloMat };
  }, [compact, earthAt]);
  const resRef = useRef(resources);
  useEffect(() => {
    resRef.current = resources;
  }, [resources]);

  useEffect(() => {
    return () => {
      resources.domeGeo.dispose();
      resources.domeMat.dispose();
      resources.stars.geometry.dispose();
      resources.stars.material.dispose();
      resources.earthGeo.dispose();
      resources.haloGeo.dispose();
      resources.haloMat.dispose();
    };
  }, [resources]);

  useFrame((_, delta) => {
    elapsedRef.current += Math.min(delta, 0.1);
    const t = atSeconds ?? elapsedRef.current;
    if (earthRef.current) {
      // Base angle shows oceans and a crisp continent facing the camera at t = 0.
      earthRef.current.rotation.y = 0.85 + t * EARTH_TURN_SPEED;
    }
    const res = resRef.current;
    const opacity = opacityRef?.current ?? 1;
    const planetOpacity = planetOpacityRef?.current ?? opacity;
    if (groupRef.current) groupRef.current.visible = opacity > 0.004 || planetOpacity > 0.004;
    const fading = opacity < 0.999;
    res.domeMat.uniforms.uOpacity!.value = opacity;
    if (res.domeMat.transparent !== fading) {
      res.domeMat.transparent = fading;
      res.domeMat.needsUpdate = true;
    }
    const planetFading = planetOpacity < 0.999;
    res.stars.material.opacity = 0.9 * planetOpacity;
    res.haloMat.uniforms.uOpacity!.value = planetOpacity;
    if (earthGroupRef.current) earthGroupRef.current.visible = planetOpacity > 0.05;
    if (earthMatRef.current) {
      if (earthMatRef.current.transparent !== planetFading) {
        earthMatRef.current.transparent = planetFading;
        earthMatRef.current.depthWrite = !planetFading;
        earthMatRef.current.needsUpdate = true;
      }
      earthMatRef.current.opacity = planetOpacity;
    }
  });

  const domeOrder = -990 + renderOrderOffset;
  return (
    <group ref={groupRef} name="moon-sky">
      <mesh geometry={resources.domeGeo} material={resources.domeMat} renderOrder={domeOrder} frustumCulled={false} />
      <points geometry={resources.stars.geometry} material={resources.stars.material} renderOrder={domeOrder + 1} />
      <group ref={earthGroupRef} position={[...earthAt]} rotation={[0.18, 0, -0.32]}>
        <mesh ref={earthRef} geometry={resources.earthGeo} renderOrder={domeOrder + 2}>
          <meshStandardMaterial
            ref={earthMatRef}
            color="#d8e0ea"
            map={earthMap}
            roughness={0.78}
            metalness={0.02}
            emissive="#10253a"
            emissiveIntensity={0.08}
          />
        </mesh>
        <mesh geometry={resources.haloGeo} material={resources.haloMat} renderOrder={domeOrder + 3} />
      </group>
    </group>
  );
}
