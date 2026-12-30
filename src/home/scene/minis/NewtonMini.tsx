/**
 * Newton miniature for the home page: reuses the real Room, RoomLife, FirstPrism (static start props),
 * and the beam/fan/wall/dust shaders and math at the exact start state (one flint prism at minimum
 * deviation, full colour band on the right wall). Never reads or mutates newtonStore, shownSetup,
 * liveTrace, or hands. Adds no lights, so the row's shared sun and other miniatures stay untouched.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  DynamicDrawUsage,
  LinearFilter,
  NormalBlending,
  RGBAFormat,
  ShaderMaterial,
} from 'three';
import { createRandom } from '../../../scene/random';
import { StaticMerge } from '../../../scene/StaticMerge';
import { BEAM_WIDTH, HOLE, LIGHT_NM, ROOM, WALL_X } from '../../../experiments/newton/layout';
import type { LightTrace } from '../../../experiments/newton/types';
import { extractSunbeamSegments, extractWallSpot, sampleLightAtPoint } from '../../../experiments/newton/scene/beam/beamMath';
import {
  DUST_FRAGMENT,
  DUST_VERTEX,
  FAN_FRAGMENT,
  FAN_VERTEX,
  FLOOR_SPILL_FRAGMENT,
  QUAD_VERTEX,
  SUNBEAM_FRAGMENT,
  WALL_BAND_FRAGMENT,
} from '../../../experiments/newton/scene/beam/shaders';
import { WARM_SUN_RGB, wavelengthToRgb, type Rgb } from '../../../experiments/newton/scene/beam/spectrum';
import { FirstPrism } from '../../../experiments/newton/scene/prism/FirstPrism';
import { Room } from '../../../experiments/newton/scene/room/Room';
import { RoomLife } from '../../../experiments/newton/scene/room/RoomLife';
import { newtonStartState } from './places';

/** Total dust motes scattered along the light plane; only lit ones are rendered by the shader. */
const DUST_COUNT = 260;

/** Builds a smooth 256-texel 1D spectral RGBA texture from red (bottom) to violet (top). */
function createSpectrumTexture(height = 256): DataTexture {
  const data = new Uint8Array(height * 4);
  const rgb: Rgb = [0, 0, 0];
  for (let i = 0; i < height; i++) {
    const t = i / (height - 1);
    const nm = LIGHT_NM.red + t * (LIGHT_NM.violet - LIGHT_NM.red);
    wavelengthToRgb(nm, rgb);
    const idx = i * 4;
    data[idx] = Math.round(Math.min(1, rgb[0] ** (1 / 2.2)) * 255);
    data[idx + 1] = Math.round(Math.min(1, rgb[1] ** (1 / 2.2)) * 255);
    data[idx + 2] = Math.round(Math.min(1, rgb[2] ** (1 / 2.2)) * 255);
    data[idx + 3] = 255;
  }
  const tex = new DataTexture(data, 1, height, RGBAFormat);
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Clamps a value to [0, 1]. */
function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Returns how strongly the centre of the fan stays warm white near the exit face. */
function overlapWhiteMix(spreadHeight: number): number {
  return clamp01(1 - (spreadHeight / (BEAM_WIDTH * 2.15)) * 0.65);
}

/** Builds the static continuous colour-fan ribbon geometry for the start trace (single draw call). */
function buildStartFanGeometry(trace: LightTrace): BufferGeometry {
  const paths = trace.paths;
  const n = paths.length;
  const positions: number[] = [];
  const alphas: number[] = [];
  const across: number[] = [];
  const along: number[] = [];
  const whiteMix: number[] = [];
  const tints: number[] = [];

  /** Appends one quad (two triangles) to the dynamic fan attribute arrays. */
  const pushQuad = (
    x0: number, y0: number,
    x1: number, y1: number,
    x2: number, y2: number,
    x3: number, y3: number,
    a0: number, a1: number,
    ac0: number, ac1: number,
    al0: number, al1: number,
    wm0: number, wm1: number,
  ): void => {
    const xs = [x0, x1, x2, x0, x2, x3];
    const ys = [y0, y1, y2, y0, y2, y3];
    const as = [a0, a1, a1, a0, a1, a0];
    const acs = [ac0, ac0, ac1, ac0, ac1, ac1];
    const als = [al0, al1, al1, al0, al1, al0];
    const wms = [wm0, wm1, wm1, wm0, wm1, wm0];
    for (let i = 0; i < 6; i++) {
      positions.push(xs[i]!, ys[i]!, 0);
      alphas.push(as[i]!);
      across.push(acs[i]!);
      along.push(als[i]!);
      whiteMix.push(wms[i]!);
      tints.push(WARM_SUN_RGB[0], WARM_SUN_RGB[1], WARM_SUN_RGB[2]);
    }
  };

  if (n >= 2) {
    let maxSegs = 0;
    for (let i = 0; i < n; i++) {
      const pi = paths[i];
      if (!pi) continue;
      const s = Math.max(0, pi.points.length - 1 - pi.splitsAt);
      if (s > maxSegs) maxSegs = s;
    }

    const halfBeam = BEAM_WIDTH * 0.5;
    for (let seg = 0; seg < maxSegs; seg++) {
      const firstPath = paths[0];
      const lastPath = paths[n - 1];
      const f0 = firstPath?.points[firstPath.splitsAt + seg];
      const l0 = lastPath?.points[lastPath.splitsAt + seg];
      const f1 = firstPath?.points[firstPath.splitsAt + seg + 1];
      const l1 = lastPath?.points[lastPath.splitsAt + seg + 1];

      const spreadStart = f0 && l0 ? Math.hypot(l0.x - f0.x, l0.y - f0.y) : 0;
      const spreadEnd = f1 && l1 ? Math.hypot(l1.x - f1.x, l1.y - f1.y) : 0;
      const whiteStart = overlapWhiteMix(spreadStart);
      const whiteEnd = overlapWhiteMix(spreadEnd);
      const widenStart = seg === 0 ? halfBeam : 0;

      const midPath = paths[Math.floor(n / 2)];
      const m0 = midPath?.points[midPath.splitsAt + seg];
      const m1 = midPath?.points[midPath.splitsAt + seg + 1];
      let segNx = 0;
      let segNy = 1;
      if (m0 && m1) {
        const mdx = m1.x - m0.x;
        const mdy = m1.y - m0.y;
        const mlen = Math.hypot(mdx, mdy) || 1;
        segNx = -mdy / mlen;
        segNy = mdx / mlen;
      }

      for (let i = 0; i < n - 1; i++) {
        const pA = paths[i];
        const pB = paths[i + 1];
        if (!pA || !pB) continue;
        const ptA0 = pA.points[pA.splitsAt + seg];
        const ptA1 = pA.points[pA.splitsAt + seg + 1];
        const ptB0 = pB.points[pB.splitsAt + seg];
        const ptB1 = pB.points[pB.splitsAt + seg + 1];
        if (!ptA0 || !ptA1 || !ptB0 || !ptB1) continue;

        const ac0 = i / (n - 1);
        const ac1 = (i + 1) / (n - 1);
        const offA = (ac0 - 0.5) * 2;
        const offB = (ac1 - 0.5) * 2;
        const reachesWall = Math.max(ptA1.x, ptB1.x) > WALL_X - 0.5;
        pushQuad(
          ptA0.x + segNx * offA * widenStart, ptA0.y + segNy * offA * widenStart,
          ptA1.x, ptA1.y,
          ptB1.x, ptB1.y,
          ptB0.x + segNx * offB * widenStart, ptB0.y + segNy * offB * widenStart,
          seg === 0 ? 0.62 : 0.56, reachesWall ? 0.44 : 0.54,
          ac0, ac1,
          seg === 0 ? 0.0 : 0.45, reachesWall ? 1.0 : 0.85,
          whiteStart, whiteEnd,
        );
      }
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute('aAlpha', new BufferAttribute(new Float32Array(alphas), 1));
  geo.setAttribute('aAcross', new BufferAttribute(new Float32Array(across), 1));
  geo.setAttribute('aAlong', new BufferAttribute(new Float32Array(along), 1));
  geo.setAttribute('aWhiteMix', new BufferAttribute(new Float32Array(whiteMix), 1));
  geo.setAttribute('aTint', new BufferAttribute(new Float32Array(tints), 3));
  return geo;
}

/** Seeded dust mote coordinates and drift frequencies for the static start beam. */
interface DustSeeds {
  bx: Float32Array;
  by: Float32Array;
  bz: Float32Array;
  sx: Float32Array;
  sy: Float32Array;
  phase: Float32Array;
}

/** Generates deterministic dust seeds clustered near the light plane (z = 0). */
function createDustSeeds(): DustSeeds {
  const rand = createRandom(166602);
  const bx = new Float32Array(DUST_COUNT);
  const by = new Float32Array(DUST_COUNT);
  const bz = new Float32Array(DUST_COUNT);
  const sx = new Float32Array(DUST_COUNT);
  const sy = new Float32Array(DUST_COUNT);
  const phase = new Float32Array(DUST_COUNT);
  for (let i = 0; i < DUST_COUNT; i++) {
    bx[i] = HOLE.x + 0.15 + rand() * (WALL_X - HOLE.x - 0.3);
    by[i] = ROOM.yFloor + 0.7 + rand() * (ROOM.yTop - 1.1);
    bz[i] = (rand() - 0.5) * 0.42;
    sx[i] = 0.08 + rand() * 0.22;
    sy[i] = 0.1 + rand() * 0.24;
    phase[i] = rand();
  }
  return { bx, by, bz, sx, sy, phase };
}

/** Writes dust mote positions and sampled beam colours for time `t` without allocating. */
function updateDustBuffer(
  trace: LightTrace,
  seeds: DustSeeds,
  posAttr: BufferAttribute,
  lightAttr: BufferAttribute,
  colorAttr: BufferAttribute,
  t: number,
  tmpRgb: Rgb,
): void {
  const pos = posAttr.array as Float32Array;
  const lights = lightAttr.array as Float32Array;
  const colors = colorAttr.array as Float32Array;
  for (let i = 0; i < DUST_COUNT; i++) {
    const ph = seeds.phase[i] ?? 0;
    const p = ph * 6.2831853;
    const x = (seeds.bx[i] ?? 0) + Math.sin(t * (seeds.sx[i] ?? 0.1) + p) * 0.28 + Math.sin(t * 0.13 + p * 2.1) * 0.11;
    const y = (seeds.by[i] ?? 0) + Math.cos(t * (seeds.sy[i] ?? 0.1) + p * 1.7) * 0.24 + Math.sin(t * 0.09 + p * 3.1) * 0.09;
    const z = (seeds.bz[i] ?? 0) + Math.sin(t * 0.17 + p * 2.7) * 0.06;
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    lights[i] = sampleLightAtPoint(trace, x, y, z, tmpRgb);
    colors[i * 3] = tmpRgb[0];
    colors[i * 3 + 1] = tmpRgb[1];
    colors[i * 3 + 2] = tmpRgb[2];
  }
  posAttr.needsUpdate = true;
  lightAttr.needsUpdate = true;
  colorAttr.needsUpdate = true;
}

/** Transforms a 2D segment into centre position, length, and Z rotation. */
function segmentPose(a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    x: (a.x + b.x) * 0.5,
    y: (a.y + b.y) * 0.5,
    len: Math.hypot(dx, dy),
    angle: Math.atan2(dy, dx),
  };
}

/** Holds the start beam, colour fan, wall band, floor spill, and dust mote GPU resources and clock. */
class StartLightState {
  readonly spectrumTex = createSpectrumTexture(256);
  readonly fanGeo: BufferGeometry;
  readonly incomingMat: ShaderMaterial;
  readonly internalMat: ShaderMaterial;
  readonly fanMat: ShaderMaterial;
  readonly bandMat: ShaderMaterial;
  readonly spillMat: ShaderMaterial;
  readonly dustGeo: BufferGeometry;
  readonly dustMat: ShaderMaterial;
  readonly spot: ReturnType<typeof extractWallSpot>;
  readonly bandWidth = 0.92;
  readonly bandHeight: number;
  private readonly trace: LightTrace;
  private readonly seeds = createDustSeeds();
  private readonly posAttr: BufferAttribute;
  private readonly lightAttr: BufferAttribute;
  private readonly colorAttr: BufferAttribute;
  private readonly tmpRgb: Rgb = [0, 0, 0];
  private time = 0;

  /** Builds all start-state beam resources once from the pure light trace. */
  constructor(trace: LightTrace) {
    this.trace = trace;
    this.fanGeo = buildStartFanGeometry(trace);
    this.incomingMat = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: SUNBEAM_FRAGMENT,
      uniforms: {
        uColor: { value: [1.0, 0.94, 0.78] },
        uIntensity: { value: 0.68 },
        uTime: { value: 0 },
        uFadeStart: { value: 0.015 },
        uFadeEnd: { value: 0.035 },
        uEdgeTint: { value: 0.0 },
        uAlongStart: { value: 1.38 },
        uAlongEnd: { value: 0.8 },
        uCoreBoost: { value: 0.72 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });
    this.internalMat = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: SUNBEAM_FRAGMENT,
      uniforms: {
        uColor: { value: [WARM_SUN_RGB[0], WARM_SUN_RGB[1], WARM_SUN_RGB[2]] },
        uIntensity: { value: 0.52 },
        uTime: { value: 0 },
        uFadeStart: { value: 0.0 },
        uFadeEnd: { value: 0.0 },
        uEdgeTint: { value: 0.55 },
        uAlongStart: { value: 1.05 },
        uAlongEnd: { value: 0.92 },
        uCoreBoost: { value: 0.35 },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      side: DoubleSide,
    });
    this.fanMat = new ShaderMaterial({
      vertexShader: FAN_VERTEX,
      fragmentShader: FAN_FRAGMENT,
      uniforms: {
        uSpectrum: { value: this.spectrumTex },
        uWarmSun: { value: [WARM_SUN_RGB[0], WARM_SUN_RGB[1], WARM_SUN_RGB[2]] },
        uIntensity: { value: 0.82 },
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      side: DoubleSide,
    });

    this.spot = extractWallSpot(trace);
    this.bandHeight = Math.max(0.5, this.spot.yMax - this.spot.yMin) + 0.64;
    this.bandMat = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: WALL_BAND_FRAGMENT,
      uniforms: {
        uSpectrum: { value: this.spectrumTex },
        uOpacity: { value: 0.95 },
        uMode: { value: 1 },
        uSpotColor: { value: [1, 1, 1] },
        uAspect: { value: this.bandHeight / this.bandWidth },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    this.spillMat = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: FLOOR_SPILL_FRAGMENT,
      uniforms: {
        uColor: { value: [0.92, 0.78, 0.58] },
        uOpacity: { value: 0.1 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    const rand = createRandom(166603);
    this.dustGeo = new BufferGeometry();
    const sizes = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) sizes[i] = 1.25 + rand() * 1.65;
    this.posAttr = new BufferAttribute(new Float32Array(DUST_COUNT * 3), 3).setUsage(DynamicDrawUsage);
    this.lightAttr = new BufferAttribute(new Float32Array(DUST_COUNT), 1).setUsage(DynamicDrawUsage);
    this.colorAttr = new BufferAttribute(new Float32Array(DUST_COUNT * 3), 3).setUsage(DynamicDrawUsage);
    this.dustGeo.setAttribute('position', this.posAttr);
    this.dustGeo.setAttribute('aLight', this.lightAttr);
    this.dustGeo.setAttribute('aColor', this.colorAttr);
    this.dustGeo.setAttribute('aSize', new BufferAttribute(sizes, 1));
    this.dustGeo.setAttribute('aPhase', new BufferAttribute(this.seeds.phase, 1));
    this.dustMat = new ShaderMaterial({
      vertexShader: DUST_VERTEX,
      fragmentShader: DUST_FRAGMENT,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    updateDustBuffer(this.trace, this.seeds, this.posAttr, this.lightAttr, this.colorAttr, 0, this.tmpRgb);
  }

  /** Advances the shimmer and dust motes by one frame without allocating. */
  step(deltaS: number, pixelRatio: number): void {
    this.time += Math.min(0.1, deltaS);
    const t = this.time;
    if (this.incomingMat.uniforms.uTime) this.incomingMat.uniforms.uTime.value = t;
    if (this.internalMat.uniforms.uTime) this.internalMat.uniforms.uTime.value = t;
    if (this.fanMat.uniforms.uTime) this.fanMat.uniforms.uTime.value = t;
    if (this.dustMat.uniforms.uTime) this.dustMat.uniforms.uTime.value = t;
    if (this.dustMat.uniforms.uPixelRatio) this.dustMat.uniforms.uPixelRatio.value = Math.min(pixelRatio, 2);
    updateDustBuffer(this.trace, this.seeds, this.posAttr, this.lightAttr, this.colorAttr, t, this.tmpRgb);
  }

  /** Frees all graphics memory. */
  dispose(): void {
    this.spectrumTex.dispose();
    this.fanGeo.dispose();
    this.incomingMat.dispose();
    this.internalMat.dispose();
    this.fanMat.dispose();
    this.bandMat.dispose();
    this.spillMat.dispose();
    this.dustGeo.dispose();
    this.dustMat.dispose();
  }
}

/** Per-frame driver mounted only while Newton is the active middle stop. */
function BeamLife({ light }: { light: StartLightState }) {
  const gl = useThree((s) => s.gl);
  useFrame((_, deltaS) => light.step(deltaS, gl.getPixelRatio()));
  return null;
}

/** Static start-state sunbeam, colour fan, wall spectral band, floor spill, and twinkling dust. */
function StartLight({ trace, live }: { trace: LightTrace; live: boolean }) {
  const res = useMemo(() => new StartLightState(trace), [trace]);
  useEffect(() => () => res.dispose(), [res]);

  const { incoming, internal } = useMemo(() => extractSunbeamSegments(trace), [trace]);
  const inPose = incoming ? segmentPose(incoming.start, incoming.end) : null;
  const intPose = internal ? segmentPose(internal.start, internal.end) : null;

  return (
    <group name="newton-mini-light">
      {inPose && (
        <mesh position={[inPose.x, inPose.y, 0]} rotation={[0, 0, inPose.angle]} scale={[inPose.len, BEAM_WIDTH * 1.48, 1]} renderOrder={4}>
          <planeGeometry args={[1, 1]} />
          <primitive object={res.incomingMat} attach="material" />
        </mesh>
      )}
      {intPose && (
        <mesh position={[intPose.x, intPose.y, 0]} rotation={[0, 0, intPose.angle]} scale={[intPose.len, BEAM_WIDTH * 1.04, 1]} renderOrder={5}>
          <planeGeometry args={[1, 1]} />
          <primitive object={res.internalMat} attach="material" />
        </mesh>
      )}
      <mesh position={[HOLE.x + 0.025, HOLE.y, 0]} rotation={[0, Math.PI * 0.5, 0]} scale={HOLE.radius * 2.5} renderOrder={6}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#ffebc2" transparent opacity={0.42} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh geometry={res.fanGeo} material={res.fanMat} renderOrder={5} />
      <mesh position={[WALL_X - 0.015, res.spot.centerY, 0]} rotation={[0, -Math.PI * 0.5, 0]} scale={[res.bandWidth, res.bandHeight, 1]} renderOrder={6}>
        <planeGeometry args={[1, 1]} />
        <primitive object={res.bandMat} attach="material" />
      </mesh>
      <mesh position={[WALL_X - 1.35, ROOM.yFloor + 0.012, 0]} rotation={[-Math.PI * 0.5, 0, Math.PI]} scale={[2.5, 2.2, 1]} renderOrder={3}>
        <planeGeometry args={[1, 1]} />
        <primitive object={res.spillMat} attach="material" />
      </mesh>
      <points geometry={res.dustGeo} material={res.dustMat} renderOrder={7} />
      {live && <BeamLife light={res} />}
    </group>
  );
}

/** Newton diorama in its start state: one flint prism splitting sunlight into a colour band on the wall. */
export function NewtonMini({ live }: { live: boolean }) {
  const start = useMemo(() => newtonStartState(), []);
  return (
    <group name="newton-mini">
      <Room />
      <RoomLife />
      <StaticMerge>
        <FirstPrism pose={start.pose} glass={start.state.glass} innerChord={start.innerChord} />
      </StaticMerge>
      <StartLight trace={start.trace} live={live} />
    </group>
  );
}
