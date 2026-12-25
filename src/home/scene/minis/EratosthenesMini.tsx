/**
 * Eratosthenes miniature for the home page: reuses the experiment's real geometries, shaders,
 * textures, and Life component at the exact start state (sun -22°, distance 5,000 stadia).
 * Never reads or mutates eraStore or hands. When `live={false}`, zero `useFrame` callbacks run.
 */
import { useFrame, useThree, type RootState } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  ShaderMaterial,
  Vector2,
} from 'three';
import { useI18n } from '../../../i18n';
import { MATERIALS, PALETTE } from '../../../scene/look';
import { createRandom } from '../../../scene/random';
import { bakeSurface } from '../../../scene/textures/bakeSurface';
import { LIMESTONE, WALNUT } from '../../../scene/textures/surfaces';
import {
  BACK_STAGE,
  DISTANCE_RANGE,
  EARTH_RADIUS,
  FLOOR,
  SLAB,
  STICK,
  SUN,
  SUN_RANGE,
  SYENE,
  WELL,
  placeOnEarth,
  shadowTip,
  sunDirection,
  sunPlace,
} from '../../../experiments/eratosthenes/layout';
import { readingsOf } from '../../../experiments/eratosthenes/state/readings';
import { buildCaravanParts, caravanMotionAt, caravanX, createCaravanMotion } from '../../../experiments/eratosthenes/scene/land/caravan';
import { buildAlexandria } from '../../../experiments/eratosthenes/scene/land/cityShapes';
import { EarthBlock } from '../../../experiments/eratosthenes/scene/land/EarthBlock';
import { groundY, ROAD, sandOffset } from '../../../experiments/eratosthenes/scene/land/earthShape';
import { SLAB_PIECE } from '../../../experiments/eratosthenes/scene/land/earthShape';
import { buildRoadStones } from '../../../experiments/eratosthenes/scene/land/Land';
import { createLettering } from '../../../experiments/eratosthenes/scene/land/lettering';
import { Life } from '../../../experiments/eratosthenes/scene/land/Life';
import { Palms } from '../../../experiments/eratosthenes/scene/land/Palms';
import { BAND } from '../../../experiments/eratosthenes/scene/land/plinth';
import { PLATE_WORDS } from '../../../experiments/eratosthenes/scene/land/signTexts';
import { StoneFloor } from '../../../experiments/eratosthenes/scene/land/StoneFloor';
import { Syene } from '../../../experiments/eratosthenes/scene/land/Syene';
import { Town } from '../../../experiments/eratosthenes/scene/land/Town';
import { createBeamMaterial, createShaftMaterial, createWellUniforms } from '../../../experiments/eratosthenes/scene/land/wellMaterials';
import { buildBeam, buildLining, buildRing, buildShaft, buildThings } from '../../../experiments/eratosthenes/scene/land/wellShape';
import { buildDisc } from '../../../experiments/eratosthenes/scene/stage/discShape';
import { ANGLE_GOLD, RAY_GOLD } from '../../../experiments/eratosthenes/scene/sun/gold';
import { wellRayEnd } from '../../../experiments/eratosthenes/scene/sun/lightPath';
import { FACE_Z, HALF_DEPTH, createPoint, createShaft } from '../../../experiments/eratosthenes/scene/sun/stickShape';
import { SunArc } from '../../../experiments/eratosthenes/scene/sun/SunArc';
import { BALL_RADIUS, createSpikes } from '../../../experiments/eratosthenes/scene/sun/sunShape';
import { createFanGeometry, Wedge } from '../../../experiments/eratosthenes/scene/sun/wedge';

const PLINTH = { xMin: SLAB.xMin + 0.2, xMax: SLAB.xMax - 0.05, zMin: SLAB.zMin + 0.05, zMax: SLAB.zMax - 0.05 };
const PLATE = { x: 0.2, width: 4.4, height: 0.32, thickness: 0.03, letters: 0.235 } as const;
const ALEX_PALMS = [[-1.78, -2.04, 0.92, 0.3], [-0.52, -1.98, 1, 2.2], [-0.44, -1.3, 0.62, 4], [0.68, -1.2, 0.72, 5.1], [-2.86, -2.05, 0.7, 1.1]] as const;
const WOOD_BUMPS = new Vector2(0.6, 0.6);

/** Exact start readings matching Eratosthenes' initial state. */
const START_SUN = SUN_RANGE.start;
const START_DIST = DISTANCE_RANGE.start;
const START_READINGS = readingsOf({ sunAngleDeg: START_SUN, distanceStadia: START_DIST });
const RAY_LENGTH = 7.2;
const RAY_RADIUS = 0.018;
const MIN_RAY_PX = 0.8;
const FLOW_SPEED = 0.9;
const FLOW_SPACING = 2.4;
const FLOW_PERIOD_S = FLOW_SPACING / FLOW_SPEED;
const BREATH_S = 7;
const TURN_S = 150;
const SUN_LOOP_S = BREATH_S * TURN_S;

/** Brass plate under the slab in the active language. */
function StartPlate() {
  const { language, pick } = useI18n();
  const lettering = useMemo(() => createLettering({ width: PLATE.width, height: PLATE.height, letters: PLATE.letters, style: 'brass' }), []);
  useEffect(() => () => lettering.dispose(), [lettering]);
  useEffect(() => { void lettering.write(pick(PLATE_WORDS)); }, [lettering, language, pick]);
  return (
    <group position={[PLATE.x, BAND.middleY, PLINTH.zMax + BAND.out]}>
      <mesh castShadow>
        <boxGeometry args={[PLATE.width, PLATE.height, PLATE.thickness]} />
        <meshStandardMaterial {...MATERIALS.brass} />
      </mesh>
      <mesh position={[0, 0, PLATE.thickness / 2 + 0.002]}>
        <planeGeometry args={[PLATE.width - 0.02, PLATE.height - 0.02]} />
        <meshStandardMaterial {...MATERIALS.brass} color="#ffffff" map={lettering.texture} roughness={0.42} metalness={0.75} />
      </mesh>
    </group>
  );
}

/** Static caravan at the start midpoint, matching Caravan.tsx. */
function StartCaravan() {
  const parts = useMemo(() => buildCaravanParts(), []);
  const material = useMemo(() => new MeshStandardMaterial({ ...MATERIALS.rope, color: '#ffffff', vertexColors: true }), []);
  const motion = useMemo(() => {
    const state = createCaravanMotion();
    caravanMotionAt(0, true, state);
    return state;
  }, []);
  const x = caravanX(START_DIST);
  const y = groundY(x) + sandOffset(x, ROAD.z);
  const tiltZ = Math.asin((SYENE.x - x) / EARTH_RADIUS);
  useEffect(() => () => {
    parts.body.dispose();
    for (const camel of parts.camels) {
      camel.head.dispose();
      camel.tail.dispose();
      camel.load.dispose();
    }
    material.dispose();
  }, [parts, material]);
  return (
    <group position={[x, y, ROAD.z]} rotation={[0, 0, tiltZ]} name="caravan">
      <mesh geometry={parts.body} material={material} castShadow receiveShadow />
      {parts.camels.map((camel, i) => {
        const m = motion.camels[i]!;
        return (
          <group key={i}>
            <mesh geometry={camel.head} material={material} position={[...camel.headPivot]} rotation={[0, m.headYaw, m.headPitch]} castShadow receiveShadow />
            <mesh geometry={camel.tail} material={material} position={[...camel.tailPivot]} rotation={[m.tailSway, 0, 0]} castShadow receiveShadow />
            <mesh geometry={camel.load} material={material} position={[...camel.loadPivot]} rotation={[m.loadRoll, 0, 0]} castShadow receiveShadow />
          </group>
        );
      })}
    </group>
  );
}

/** Holds the well's shader uniforms, meshes, and glimmer clock. */
class StartWellState {
  readonly uniforms = createWellUniforms();
  readonly materials = {
    shaft: createShaftMaterial(this.uniforms),
    beam: createBeamMaterial(this.uniforms),
  };
  readonly shapes = {
    shaft: buildShaft(),
    beam: buildBeam(),
    lining: buildLining(),
    ring: buildRing(),
    things: buildThings(),
  };

  /** Sets the well to the start sun angle. */
  constructor() {
    const [sx, sy] = sunDirection(START_SUN);
    this.uniforms.uSun.value.set(sx, sy);
    this.uniforms.uBottom.value = START_READINGS.wellBottomShare;
  }

  /** Advances the water glimmer by one real frame. */
  step(deltaS: number): void {
    this.uniforms.uTime.value += Math.min(deltaS, 0.1);
  }

  /** Frees all graphics memory. */
  dispose(): void {
    Object.values(this.materials).forEach((m) => m.dispose());
    Object.values(this.shapes).forEach((s) => s.dispose());
  }
}

/** Per-frame glimmer driver mounted only while `live`. */
function WellRunner({ well }: { well: StartWellState }) {
  useFrame((_, deltaS) => well.step(deltaS));
  return null;
}

/** Cutaway well at the start sun angle. */
function StartWell({ live }: { live: boolean }) {
  const gl = useThree((state) => state.gl);
  const stone = useMemo(() => ({ map: bakeSurface(gl, LIMESTONE, 'map'), normalMap: bakeSurface(gl, LIMESTONE, 'normalMap') }), [gl]);
  const well = useMemo(() => new StartWellState(), []);
  useEffect(() => () => well.dispose(), [well]);
  const { shapes, materials } = well;
  return (
    <group position={[WELL.x, 0, WELL.z]}>
      <mesh geometry={shapes.shaft} material={materials.shaft} />
      <mesh geometry={shapes.beam} material={materials.beam} renderOrder={2} />
      <mesh geometry={shapes.lining}>
        <meshStandardMaterial {...MATERIALS.stone} {...stone} color="#ffffff" vertexColors />
      </mesh>
      <mesh geometry={shapes.ring} receiveShadow>
        <meshStandardMaterial {...MATERIALS.stone} />
      </mesh>
      <mesh geometry={shapes.things} castShadow receiveShadow>
        <meshStandardMaterial {...MATERIALS.stone} color="#ffffff" vertexColors />
      </mesh>
      {live && <WellRunner well={well} />}
    </group>
  );
}

/** Paints the wood grain and ten notches of the gnomon sticks. */
function paintStickGrain(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 1024;
  const pen = canvas.getContext('2d');
  if (pen) {
    const random = createRandom(72);
    pen.fillStyle = PALETTE.woodDark;
    pen.fillRect(0, 0, 128, 1024);
    for (let i = 0; i < 900; i++) {
      pen.globalAlpha = 0.08 + random() * 0.2;
      pen.fillStyle = random() < 0.55 ? PALETTE.walnutDark : PALETTE.wood;
      pen.fillRect(random() * 128, random() * 1024, 1 + random() * 1.5, 60 + random() * 320);
    }
    for (let tenth = 1; tenth < 10; tenth++) {
      const y = 1024 * (1 - tenth / 10);
      pen.globalAlpha = 0.9;
      pen.fillStyle = PALETTE.walnutDark;
      pen.fillRect(0, y - 3, 128, 5);
      pen.globalAlpha = 0.55;
      pen.fillStyle = PALETTE.woodLight;
      pen.fillRect(0, y + 2, 128, 2);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The two measuring sticks at Syene and 5,000 stadia Alexandria. */
function StartSticks() {
  const parts = useMemo(() => ({ shaft: createShaft(), point: createPoint(), grain: paintStickGrain() }), []);
  useEffect(() => () => Object.values(parts).forEach((part) => part.dispose()), [parts]);
  const places = [placeOnEarth(0), placeOnEarth(START_DIST)];
  return (
    <group>
      {places.map((place, i) => (
        <group key={i} position={[place.x, place.y, STICK.z]} rotation={[0, 0, place.tiltRad]}>
          <mesh geometry={parts.shaft} castShadow receiveShadow dispose={null}>
            <meshStandardMaterial {...MATERIALS.woodDark} color="#ffffff" map={parts.grain} />
          </mesh>
          <mesh geometry={parts.point} castShadow dispose={null}>
            <meshStandardMaterial {...MATERIALS.brass} color="#b57d2a" emissive="#b57d2a" emissiveIntensity={0.22} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Holds the sun ball's shaders, wreath mesh, and idle clock. */
class StartSunState {
  readonly ball = new ShaderMaterial({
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
  readonly halo = new ShaderMaterial({
    uniforms: { strength: { value: 0.75 }, tone: { value: new Color('#fff0c2') } },
    vertexShader: /* glsl */ `
      varying vec2 at;
      void main() {
        at = position.xy;
        vec4 seen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        seen.xy += position.xy * 1.45;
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
  readonly spikes = createSpikes();
  private time = 0;

  /** Advances the slow breathing halo and rotating wreath. */
  step(deltaS: number, wreath: Mesh | null): void {
    this.time = (this.time + Math.min(deltaS, 0.1)) % SUN_LOOP_S;
    if (wreath) wreath.rotation.z = (2 * Math.PI * this.time) / TURN_S;
    this.halo.uniforms.strength!.value = 0.75 + 0.05 * Math.sin((2 * Math.PI * this.time) / BREATH_S);
  }

  /** Frees all graphics memory. */
  dispose(): void {
    this.ball.dispose();
    this.halo.dispose();
    this.spikes.dispose();
  }
}

/** Per-frame sun driver mounted only while `live`. */
function SunRunner({ sun, wreath }: { sun: StartSunState; wreath: { current: Mesh | null } }) {
  useFrame((_, deltaS) => sun.step(deltaS, wreath.current));
  return null;
}

/** Start sun ball on its brass arc. */
function StartSunBall({ live }: { live: boolean }) {
  const wreath = useRef<Mesh>(null);
  const sun = useMemo(() => new StartSunState(), []);
  useEffect(() => () => sun.dispose(), [sun]);
  return (
    <group position={[...sunPlace(START_SUN)]} dispose={null}>
      <mesh material={sun.halo} position-z={-0.4} renderOrder={-1} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>
      <mesh material={sun.ball}><sphereGeometry args={[BALL_RADIUS, 48, 32]} /></mesh>
      <mesh ref={wreath} geometry={sun.spikes}>
        <meshStandardMaterial {...MATERIALS.brass} color={PALETTE.highlight} emissive={ANGLE_GOLD.fill} emissiveIntensity={0.35} />
      </mesh>
      {live && <SunRunner sun={sun} wreath={wreath} />}
    </group>
  );
}

/** Pixels per scene unit at the middle of the scene, for ray width clamping. */
function pixelScale({ camera, size }: RootState): number {
  const zoom = (camera.projectionMatrix.elements[5] * size.height) / 2;
  return 'isPerspectiveCamera' in camera ? zoom / camera.position.length() : zoom;
}

/** Holds the sunlight rays' shared shape, shader material, and flow clock. */
class StartRaysState {
  readonly shape = new CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0);
  readonly material = new ShaderMaterial({
    uniforms: { flow: { value: 0 }, core: { value: new Color(RAY_GOLD.core) }, side: { value: new Color(RAY_GOLD.side) } },
    vertexShader: /* glsl */ `
      varying float along; varying float facing;
      void main() {
        along = position.y * length(modelMatrix[1].xyz);
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        facing = abs(dot(normalize(normalMatrix * normal), normalize(-seen.xyz)));
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform float flow; uniform vec3 core; uniform vec3 side;
      varying float along; varying float facing;
      void main() {
        float wave = 0.5 + 0.5 * cos(6.2831853 * (along / ${FLOW_SPACING.toFixed(2)} + flow));
        float bright = wave * wave * wave;
        float fade = 1.0 - smoothstep(${(RAY_LENGTH - 3.4).toFixed(2)}, ${RAY_LENGTH.toFixed(2)}, along);
        gl_FragColor = vec4(mix(side, core, clamp(facing * 0.75 + bright * 0.35, 0.0, 1.0)), fade * (0.72 + 0.28 * bright));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  private time = 0;

  /** Advances the flowing light pulses and clamps ray thickness in pixels. */
  step(state: RootState, deltaS: number, group: Group | null): void {
    this.time = (this.time + Math.min(deltaS, 0.1)) % FLOW_PERIOD_S;
    this.material.uniforms.flow!.value = this.time / FLOW_PERIOD_S;
    const radius = Math.max(RAY_RADIUS, MIN_RAY_PX / pixelScale(state));
    if (group) {
      for (const child of group.children) {
        child.scale.x = child.scale.z = radius;
      }
    }
  }

  /** Frees all graphics memory. */
  dispose(): void {
    this.shape.dispose();
    this.material.dispose();
  }
}

/** Per-frame rays driver mounted only while `live`. */
function RaysRunner({ rays, group }: { rays: StartRaysState; group: { current: Group | null } }) {
  useFrame((state, deltaS) => rays.step(state, deltaS, group.current));
  return null;
}

/** Start sunlight rays for Syene, Alexandria, and the well. */
function StartRays({ live }: { live: boolean }) {
  const raysRef = useRef<Group>(null);
  const rays = useMemo(() => new StartRaysState(), []);
  useEffect(() => () => rays.dispose(), [rays]);
  const [sx, sy] = shadowTip(placeOnEarth(0), START_READINGS.syeneDeg);
  const [ax, ay] = shadowTip(placeOnEarth(START_DIST), START_READINGS.alexandriaDeg);
  const [wx, wy] = wellRayEnd(START_SUN);
  const rotZ = (START_SUN * Math.PI) / 180;
  const specs = [
    { id: 'syene', pos: [sx, sy, FACE_Z] as const, len: RAY_LENGTH },
    { id: 'alexandria', pos: [ax, ay, FACE_Z] as const, len: RAY_LENGTH },
    { id: 'well', pos: [wx, wy, WELL.z - 0.02] as const, len: STICK.height - wy },
  ];
  return (
    <group ref={raysRef}>
      {specs.map((spec) => (
        <mesh
          key={spec.id}
          geometry={rays.shape}
          material={rays.material}
          position={[...spec.pos]}
          rotation={[0, 0, rotZ]}
          scale={[RAY_RADIUS, spec.len, RAY_RADIUS]}
          frustumCulled={false}
          renderOrder={3}
          dispose={null}
        />
      ))}
      {live && <RaysRunner rays={rays} group={raysRef} />}
    </group>
  );
}

/** Static amber angle wedges and shadow wash for the start state. */
function StartWedges() {
  const made = useMemo(() => {
    const shapes = { fan: createFanGeometry(true), air: createFanGeometry(false) };
    const syene = new Wedge(shapes, ANGLE_GOLD, 2.55, FACE_Z);
    const alexandria = new Wedge(shapes, ANGLE_GOLD, 2.55, FACE_Z);
    const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const ink = new MeshBasicMaterial({
      color: '#33241c', opacity: 0.45, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const wash = new Group();
    [
      { place: placeOnEarth(0), deg: START_READINGS.syeneDeg },
      { place: placeOnEarth(START_DIST), deg: START_READINGS.alexandriaDeg },
    ].forEach(({ place, deg }) => {
      if (deg === 0) return;
      const [tx, ty] = shadowTip(place, deg);
      const band = new Mesh(plane, ink);
      band.position.set((place.x + tx) / 2 - Math.sin(place.tiltRad) * 0.008, (place.y + ty) / 2 + Math.cos(place.tiltRad) * 0.008, STICK.z);
      band.rotation.z = place.tiltRad;
      band.scale.set(Math.max(1e-6, Math.hypot(tx - place.x, ty - place.y)), 1, 2 * HALF_DEPTH);
      wash.add(band);
    });
    syene.update(placeOnEarth(0), START_READINGS.syeneDeg, 0.5, 0.1);
    alexandria.update(placeOnEarth(START_DIST), START_READINGS.alexandriaDeg, 0.5, 0.1);
    const group = new Group();
    group.add(wash, syene.group, alexandria.group);
    return { shapes, syene, alexandria, plane, ink, group };
  }, []);
  useEffect(() => () => {
    Object.values(made.shapes).forEach((s) => s.dispose());
    made.syene.dispose();
    made.alexandria.dispose();
    made.plane.dispose();
    made.ink.dispose();
  }, [made]);
  return <primitive object={made.group} dispose={null} />;
}

/** Walnut box holding the hidden Earth disc behind the slab (visible at start). */
function StartDiscBox() {
  const gl = useThree((state) => state.gl);
  const shapes = useMemo(() => buildDisc(), []);
  const textures = useMemo(() => ({
    wood: bakeSurface(gl, WALNUT, 'map'),
    woodBumps: bakeSurface(gl, WALNUT, 'normalMap'),
  }), [gl]);
  useEffect(() => () => Object.values(shapes).forEach((s) => s.dispose()), [shapes]);
  return (
    <group position-z={BACK_STAGE.z} dispose={null}>
      <mesh geometry={shapes.box} castShadow receiveShadow>
        <meshStandardMaterial {...MATERIALS.walnut} color="#c9b0a0" map={textures.wood} normalMap={textures.woodBumps} normalScale={WOOD_BUMPS} />
      </mesh>
      <mesh geometry={shapes.slot}>
        <meshBasicMaterial color={PALETTE.walnutDark} />
      </mesh>
    </group>
  );
}

/** Eratosthenes diorama in its start state (sun -22°, Alexandria 5,000 stadia north of Syene). */
export function EratosthenesMini({ live }: { live: boolean }) {
  const gl = useThree((state) => state.gl);
  const stone = useMemo(() => bakeSurface(gl, LIMESTONE, 'map'), [gl]);
  const stones = useMemo(() => buildRoadStones(), []);
  const alexRef = useRef<Group>(null);
  useLayoutEffect(() => {
    const { x, y, tiltRad } = placeOnEarth(START_DIST);
    alexRef.current?.position.set(x, y, 0);
    if (alexRef.current) alexRef.current.rotation.z = tiltRad;
  }, []);
  useEffect(() => () => stones.dispose(), [stones]);

  return (
    <group name="eratosthenes-mini">
      <group name="land">
        <EarthBlock piece={SLAB_PIECE} plinth={PLINTH} />
        <StartPlate />
        <StartCaravan />
        <mesh geometry={stones} castShadow receiveShadow>
          <meshStandardMaterial {...MATERIALS.stone} color="#ffffff" vertexColors map={stone} />
        </mesh>
      </group>
      <StartWell live={live} />
      <group ref={alexRef} name="alexandria">
        <StoneFloor {...FLOOR} />
        <Town build={buildAlexandria} surface={LIMESTONE} />
        <Palms spots={ALEX_PALMS} ground={-0.03} />
      </group>
      <Syene />
      <Life live={live} />
      <StartSticks />
      <SunArc />
      <StartSunBall live={live} />
      <StartRays live={live} />
      <StartWedges />
      <StartDiscBox />
    </group>
  );
}

/** Re-export of the start sun constant for tests and docs. */
export { SUN as ERA_MINI_SUN };
