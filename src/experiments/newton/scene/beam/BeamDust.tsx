/**
 * Drifting dust motes that sparkle strictly inside the lit sunbeam, colour fan, and joined white
 * beam. Each mote takes the exact colour of the light at its position and fades completely to zero
 * outside lit regions. Pure function of lab time with zero allocations inside `useFrame`.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  ShaderMaterial,
} from 'three';
import { createRandom } from '../../../../scene/random';
import { HOLE, ROOM, WALL_X } from '../../layout';
import { liveTrace } from '../../physics/glide';
import { newtonStore } from '../../state/newtonStore';
import { sampleLightAtPoint } from './beamMath';
import { DUST_FRAGMENT, DUST_VERTEX } from './shaders';
import type { Rgb } from './spectrum';

/** Total motes drifting across the light plane; only lit ones are drawn by the shader. */
const DUST_COUNT = 360;

/** Seeded home positions and motion parameters for each mote. */
interface DustSeeds {
  bx: Float32Array;
  by: Float32Array;
  bz: Float32Array;
  sx: Float32Array;
  sy: Float32Array;
  phase: Float32Array;
}

/** Creates deterministic dust seeds clustered near the light plane (z = 0). */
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

/** Renders twinkling dust sparkles coloured strictly by the local light of the beam. */
export function BeamDust() {
  const gl = useThree((s) => s.gl);
  const tmpRgb = useMemo<Rgb>(() => [0, 0, 0], []);

  const res = useMemo(() => {
    const s = createDustSeeds();
    const rand = createRandom(166603);
    const geo = new BufferGeometry();

    const positions = new Float32Array(DUST_COUNT * 3);
    const lights = new Float32Array(DUST_COUNT);
    const colors = new Float32Array(DUST_COUNT * 3);
    const sizes = new Float32Array(DUST_COUNT);

    for (let i = 0; i < DUST_COUNT; i++) {
      sizes[i] = 1.6 + rand() * 2.1;
    }

    const pAttr = new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
    const lAttr = new BufferAttribute(lights, 1).setUsage(DynamicDrawUsage);
    const cAttr = new BufferAttribute(colors, 3).setUsage(DynamicDrawUsage);

    geo.setAttribute('position', pAttr);
    geo.setAttribute('aLight', lAttr);
    geo.setAttribute('aColor', cAttr);
    geo.setAttribute('aSize', new BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new BufferAttribute(s.phase, 1));

    const mat = new ShaderMaterial({
      vertexShader: DUST_VERTEX,
      fragmentShader: DUST_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    return {
      seeds: s,
      geometry: geo,
      posAttr: pAttr,
      lightAttr: lAttr,
      colorAttr: cAttr,
      material: mat,
    };
  }, []);

  useEffect(() => {
    return () => {
      res.geometry.dispose();
      res.material.dispose();
    };
  }, [res]);

  const resRef = useRef(res);
  useEffect(() => {
    resRef.current = res;
  }, [res]);

  useFrame(() => {
    const r = resRef.current;
    const trace = liveTrace();
    const t = newtonStore.now();
    const { uTime, uPixelRatio } = r.material.uniforms;
    if (uTime) uTime.value = t;
    if (uPixelRatio) uPixelRatio.value = Math.min(gl.getPixelRatio(), 2);

    const pos = r.posAttr.array as Float32Array;
    const lights = r.lightAttr.array as Float32Array;
    const colors = r.colorAttr.array as Float32Array;
    const { seeds } = r;

    for (let i = 0; i < DUST_COUNT; i++) {
      const ph = seeds.phase[i] ?? 0;
      const p = ph * 6.2831853;
      const bx = seeds.bx[i] ?? 0;
      const by = seeds.by[i] ?? 0;
      const bz = seeds.bz[i] ?? 0;
      const sx = seeds.sx[i] ?? 0.1;
      const sy = seeds.sy[i] ?? 0.1;
      // Non-commensurate sinusoidal drift keeps dust gently moving without looping seams.
      const x = bx + Math.sin(t * sx + p) * 0.28 + Math.sin(t * 0.13 + p * 2.1) * 0.11;
      const y = by + Math.cos(t * sy + p * 1.7) * 0.24 + Math.sin(t * 0.09 + p * 3.1) * 0.09;
      const z = bz + Math.sin(t * 0.17 + p * 2.7) * 0.06;

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      const strength = sampleLightAtPoint(trace, x, y, z, tmpRgb);
      lights[i] = strength;
      colors[i * 3] = tmpRgb[0];
      colors[i * 3 + 1] = tmpRgb[1];
      colors[i * 3 + 2] = tmpRgb[2];
    }

    r.posAttr.needsUpdate = true;
    r.lightAttr.needsUpdate = true;
    r.colorAttr.needsUpdate = true;
  });

  return <points name="newton-beam-dust" geometry={res.geometry} material={res.material} renderOrder={7} />;
}
