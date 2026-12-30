/**
 * Continuous spectral colour fan rendered as a single non-overlapping ribbon mesh using a smooth
 * 1D spectral texture lookup per pixel (eliminating stripes and Mach bands at high DPI).
 * Starts at the full width of `BEAM_WIDTH` (white in the middle with coloured edges first,
 * separating into clean colours further out), handles the single-colour beam past the hole board,
 * and shows colours joining cleanly inside the second prism into a warm white beam with faint
 * coloured edges. Uses NormalBlending so colours stay saturated over the bright right wall.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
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
import type { Mesh } from 'three';
import { BEAM_WIDTH, BOARD, LIGHT_NM, WALL_X } from '../../layout';
import { liveTrace, shownSetup } from '../../physics/glide';
import { traceLight } from '../../physics/trace';
import { newtonStore } from '../../state/newtonStore';
import type { LightTrace } from '../../types';
import { extractBoardHits } from './beamMath';
import { BOARD_BAND_FRAGMENT, FAN_FRAGMENT, FAN_VERTEX, QUAD_VERTEX } from './shaders';
import { WARM_SUN_RGB, wavelengthToRgb, type Rgb } from './spectrum';

/** Upper bounds for pre-allocated fan vertex buffers. */
const MAX_QUADS = 260;
const VERTS_PER_QUAD = 6;
const MAX_VERTS = MAX_QUADS * VERTS_PER_QUAD;

/** Builds a smooth 256-texel 1D spectral RGBA texture from red (v=0) to violet (v=1). */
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

/** Computes how strongly the middle of the beam should stay warm white from finite beam width. */
function overlapWhiteMix(spreadHeight: number): number {
  const ratio = spreadHeight / (BEAM_WIDTH * 2.15);
  return clamp01(1 - ratio * 0.65);
}

/** Writes one quad (two triangles) into the pre-allocated fan buffers. */
function writeQuad(
  pos: Float32Array,
  alp: Float32Array,
  acr: Float32Array,
  alo: Float32Array,
  wmx: Float32Array,
  tnt: Float32Array,
  qIndex: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  a0: number,
  a1: number,
  across0: number,
  across1: number,
  along0: number,
  along1: number,
  white0: number,
  white1: number,
  tint: readonly [number, number, number],
  zOffset = 0,
): void {
  const v = qIndex * VERTS_PER_QUAD;
  // Triangle 1: (0, 1, 2), Triangle 2: (0, 2, 3)
  const xs: readonly number[] = [x0, x1, x2, x0, x2, x3];
  const ys: readonly number[] = [y0, y1, y2, y0, y2, y3];
  const as: readonly number[] = [a0, a1, a1, a0, a1, a0];
  const ac: readonly number[] = [across0, across0, across1, across0, across1, across1];
  const al: readonly number[] = [along0, along1, along1, along0, along1, along0];
  const wm: readonly number[] = [white0, white1, white1, white0, white1, white0];

  for (let i = 0; i < 6; i++) {
    const k = v + i;
    pos[k * 3] = xs[i]!;
    pos[k * 3 + 1] = ys[i]!;
    pos[k * 3 + 2] = zOffset;
    alp[k] = as[i]!;
    acr[k] = ac[i]!;
    alo[k] = al[i]!;
    wmx[k] = wm[i]!;
    tnt[k * 3] = tint[0];
    tnt[k * 3 + 1] = tint[1];
    tnt[k * 3 + 2] = tint[2];
  }
}

/** Renders the continuous spectral colour fan and the light stopped on the hole board. */
export function ColourFan() {
  const boardGlowRef = useRef<Mesh>(null);
  const rgbTmp = useMemo<Rgb>(() => [0, 0, 0], []);
  const preBoardCacheRef = useRef<{
    key: string;
    trace: LightTrace;
  } | null>(null);

  const res = useMemo(() => {
    const geo = new BufferGeometry();
    const positions = new Float32Array(MAX_VERTS * 3);
    const alphas = new Float32Array(MAX_VERTS);
    const across = new Float32Array(MAX_VERTS);
    const along = new Float32Array(MAX_VERTS);
    const whiteMix = new Float32Array(MAX_VERTS);
    const tints = new Float32Array(MAX_VERTS * 3);

    const pAttr = new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
    const aAttr = new BufferAttribute(alphas, 1).setUsage(DynamicDrawUsage);
    const acAttr = new BufferAttribute(across, 1).setUsage(DynamicDrawUsage);
    const alAttr = new BufferAttribute(along, 1).setUsage(DynamicDrawUsage);
    const wmAttr = new BufferAttribute(whiteMix, 1).setUsage(DynamicDrawUsage);
    const tAttr = new BufferAttribute(tints, 3).setUsage(DynamicDrawUsage);

    geo.setAttribute('position', pAttr);
    geo.setAttribute('aAlpha', aAttr);
    geo.setAttribute('aAcross', acAttr);
    geo.setAttribute('aAlong', alAttr);
    geo.setAttribute('aWhiteMix', wmAttr);
    geo.setAttribute('aTint', tAttr);
    geo.setDrawRange(0, 0);

    const tex = createSpectrumTexture(256);

    const fMat = new ShaderMaterial({
      vertexShader: FAN_VERTEX,
      fragmentShader: FAN_FRAGMENT,
      uniforms: {
        uSpectrum: { value: tex },
        uWarmSun: { value: [WARM_SUN_RGB[0], WARM_SUN_RGB[1], WARM_SUN_RGB[2]] },
        uIntensity: { value: 0.98 },
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      side: DoubleSide,
    });

    const bMat = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: BOARD_BAND_FRAGMENT,
      uniforms: {
        uSpectrum: { value: tex },
        uOpacity: { value: 0 },
        uAspect: { value: 3.0 },
        uHoleV: { value: 0.5 },
        uHoleRadiusU: { value: 0.25 },
        uHoleRadiusV: { value: 0.1 },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      side: DoubleSide,
    });

    return {
      geometry: geo,
      posAttr: pAttr,
      alpAttr: aAttr,
      acrAttr: acAttr,
      aloAttr: alAttr,
      wmAttr: wmAttr,
      tntAttr: tAttr,
      fanMaterial: fMat,
      boardMaterial: bMat,
      spectrumTex: tex,
    };
  }, []);

  useEffect(() => {
    return () => {
      res.geometry.dispose();
      res.fanMaterial.dispose();
      res.boardMaterial.dispose();
      res.spectrumTex.dispose();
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
    if (r.fanMaterial.uniforms.uTime) r.fanMaterial.uniforms.uTime.value = t;

    const pos = r.posAttr.array as Float32Array;
    const alp = r.alpAttr.array as Float32Array;
    const acr = r.acrAttr.array as Float32Array;
    const alo = r.aloAttr.array as Float32Array;
    const wmx = r.wmAttr.array as Float32Array;
    const tnt = r.tntAttr.array as Float32Array;

    const paths = trace.paths;
    const n = paths.length;
    let q = 0;

    // In the imagined world with both the board and the second prism, the ray tracer routes
    // all paths through the board hole; draw the real first-prism-to-board fan separately so
    // the spectrum between the first prism and the board stays visible as in reality.
    const imaginedBoard =
      shownSetup.imagined && shownSetup.board > 0.5 && shownSetup.second > 0.5;
    let preBoardTrace: LightTrace | null = null;
    if (imaginedBoard) {
      const key = `${shownSetup.glass}:${shownSetup.turnDeg.toFixed(3)}:${shownSetup.boardNm.toFixed(2)}`;
      if (!preBoardCacheRef.current || preBoardCacheRef.current.key !== key) {
        preBoardCacheRef.current = {
          key,
          trace: traceLight({
            glass: shownSetup.glass,
            prismTurnDeg: shownSetup.turnDeg,
            board: true,
            boardNm: shownSetup.boardNm,
            second: false,
            imagined: false,
          }),
        };
      }
      preBoardTrace = preBoardCacheRef.current.trace;
    }

    const halfBeam = BEAM_WIDTH * 0.5;

    /** Appends the continuous non-overlapping colour ribbon for one segment across `srcPaths`. */
    const emitRibbon = (
      srcPaths: readonly LightTrace['paths'][number][],
      seg: number,
      isInsideSecondWhite: boolean,
      whiteStart: number,
      whiteEnd: number,
      widenStart: number,
      widenEnd: number,
      baseStartAlpha: number,
      baseEndAlpha: number,
    ): void => {
      const count = srcPaths.length;
      if (count < 2) return;
      const midPath = srcPaths[Math.floor(count / 2)];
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

      for (let i = 0; i < count - 1 && q < MAX_QUADS; i++) {
        const pA = srcPaths[i];
        const pB = srcPaths[i + 1];
        if (!pA || !pB) continue;
        const ptA0 = pA.points[pA.splitsAt + seg];
        const ptA1 = pA.points[pA.splitsAt + seg + 1];
        const ptB0 = pB.points[pB.splitsAt + seg];
        const ptB1 = pB.points[pB.splitsAt + seg + 1];
        if (!ptA0 || !ptA1 || !ptB0 || !ptB1) continue;

        const ac0 = i / (count - 1);
        const ac1 = (i + 1) / (count - 1);
        const offA = (ac0 - 0.5) * 2;
        const offB = (ac1 - 0.5) * 2;

        const ax0 = ptA0.x + segNx * offA * widenStart;
        const ay0 = ptA0.y + segNy * offA * widenStart;
        const bx0 = ptB0.x + segNx * offB * widenStart;
        const by0 = ptB0.y + segNy * offB * widenStart;

        let ax1 = ptA1.x + segNx * offA * widenEnd;
        let ay1 = ptA1.y + segNy * offA * widenEnd;
        let bx1 = ptB1.x + segNx * offB * widenEnd;
        let by1 = ptB1.y + segNy * offB * widenEnd;

        if (isInsideSecondWhite && m1) {
          ax1 = m1.x + segNx * offA * widenEnd;
          ay1 = m1.y + segNy * offA * widenEnd;
          bx1 = m1.x + segNx * offB * widenEnd;
          by1 = m1.y + segNy * offB * widenEnd;
        }

        const reachesWall = Math.max(ptA1.x, ptB1.x) > WALL_X - 0.5;
        const endAlpha = reachesWall ? baseEndAlpha * 0.85 : baseEndAlpha;

        writeQuad(
          pos, alp, acr, alo, wmx, tnt,
          q++,
          ax0, ay0,
          ax1, ay1,
          bx1, by1,
          bx0, by0,
          baseStartAlpha, endAlpha,
          ac0, ac1,
          seg === 0 ? 0.0 : 0.45,
          reachesWall ? 1.0 : 0.85,
          whiteStart, whiteEnd,
          WARM_SUN_RGB,
        );
      }
    };

    // Draw the real first-prism-to-board fan when in the imagined world with the board.
    if (preBoardTrace && preBoardTrace.paths.length >= 2) {
      const prePaths = preBoardTrace.paths;
      const firstPre = prePaths[0];
      const lastPre = prePaths[prePaths.length - 1];
      const f0 = firstPre ? firstPre.points[firstPre.splitsAt] : undefined;
      const l0 = lastPre ? lastPre.points[lastPre.splitsAt] : undefined;
      const f1 = firstPre ? firstPre.points[firstPre.splitsAt + 1] : undefined;
      const l1 = lastPre ? lastPre.points[lastPre.splitsAt + 1] : undefined;
      const spreadStart = f0 && l0 ? Math.hypot(l0.x - f0.x, l0.y - f0.y) : 0;
      const spreadEnd = f1 && l1 ? Math.hypot(l1.x - f1.x, l1.y - f1.y) : 0;
      emitRibbon(
        prePaths,
        0,
        false,
        overlapWhiteMix(spreadStart),
        overlapWhiteMix(spreadEnd),
        halfBeam,
        0,
        0.72,
        0.64,
      );
    }

    if (n >= 2) {
      let maxSegs = 0;
      for (let i = 0; i < n; i++) {
        const pi = paths[i];
        if (!pi) continue;
        const s = Math.max(0, pi.points.length - 1 - pi.splitsAt);
        if (s > maxSegs) maxSegs = s;
      }

      const whiteMode = trace.wall === 'white';

      for (let seg = 0; seg < maxSegs; seg++) {
        const isLastJoinedSeg = whiteMode && seg === maxSegs - 1;

        if (isLastJoinedSeg) {
          // One soft warm sunlit beam leaving the second prism with faint coloured edges.
          const mid = paths[Math.floor(n / 2)];
          if (mid) {
            const p0 = mid.points[mid.splitsAt + seg];
            const p1 = mid.points[mid.splitsAt + seg + 1];
            if (p0 && p1 && q < MAX_QUADS) {
              const dx = p1.x - p0.x;
              const dy = p1.y - p0.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = (-dy / len) * BEAM_WIDTH * 0.56;
              const ny = (dx / len) * BEAM_WIDTH * 0.56;
              writeQuad(
                pos, alp, acr, alo, wmx, tnt,
                q++,
                p0.x - nx, p0.y - ny,
                p1.x - nx, p1.y - ny,
                p1.x + nx, p1.y + ny,
                p0.x + nx, p0.y + ny,
                1.15, 0.95,
                4.0, 5.0,
                0.0, 1.0,
                1.0, 1.0,
                WARM_SUN_RGB,
              );
            }
          }
          continue;
        }

        // Narrow 1–4 ray bundle past the hole board -> one soft sunlit single-colour shaft.
        let activeCount = 0;
        let axSum = 0;
        let aySum = 0;
        let bxSum = 0;
        let bySum = 0;
        let nmSum = 0;
        for (let i = 0; i < n; i++) {
          const pi = paths[i];
          if (!pi) continue;
          const p0 = pi.points[pi.splitsAt + seg];
          const p1 = pi.points[pi.splitsAt + seg + 1];
          if (p0 && p1) {
            activeCount++;
            axSum += p0.x;
            aySum += p0.y;
            bxSum += p1.x;
            bySum += p1.y;
            nmSum += pi.wavelengthNm;
          }
        }
        if (activeCount > 0 && activeCount <= 4 && q < MAX_QUADS) {
          const s0x = axSum / activeCount;
          const s0y = aySum / activeCount;
          const s1x = bxSum / activeCount;
          const s1y = bySum / activeCount;
          const dx = s1x - s0x;
          const dy = s1y - s0y;
          const len = Math.hypot(dx, dy) || 1;
          const half = BEAM_WIDTH * 0.5;
          const nx = (-dy / len) * half;
          const ny = (dx / len) * half;
          wavelengthToRgb(nmSum / activeCount, rgbTmp);
          writeQuad(
            pos, alp, acr, alo, wmx, tnt,
            q++,
            s0x - nx, s0y - ny,
            s1x - nx, s1y - ny,
            s1x + nx, s1y + ny,
            s0x + nx, s0y + ny,
            0.84, 0.62,
            2.0, 3.0,
            0.0, 1.0,
            0.0, 0.0,
            rgbTmp,
          );
          continue;
        }

        // Compute outer spread heights for this segment so overlapWhiteMix knows where colours separate.
        const firstPath = paths[0];
        const lastPath = paths[n - 1];
        const f0 = firstPath?.points[firstPath.splitsAt + seg];
        const l0 = lastPath?.points[lastPath.splitsAt + seg];
        const f1 = firstPath?.points[firstPath.splitsAt + seg + 1];
        const l1 = lastPath?.points[lastPath.splitsAt + seg + 1];

        const spreadStart = f0 && l0 ? Math.hypot(l0.x - f0.x, l0.y - f0.y) : 0;
        const spreadEnd = f1 && l1 ? Math.hypot(l1.x - f1.x, l1.y - f1.y) : 0;

        // Inside the second prism in white mode, colours squeeze back to white at the far exit face.
        const isInsideSecondWhite = whiteMode && seg === maxSegs - 2;
        const whiteStart = isInsideSecondWhite ? Math.max(0.2, overlapWhiteMix(spreadStart)) : overlapWhiteMix(spreadStart);
        const whiteEnd = isInsideSecondWhite ? 0.96 : overlapWhiteMix(spreadEnd);

        // Give the start of the fan the finite width of the sunbeam (`BEAM_WIDTH`).
        const widenStart = seg === 0 ? halfBeam : (isInsideSecondWhite ? halfBeam * 0.25 : 0);
        const widenEnd = isInsideSecondWhite ? halfBeam * 0.52 : 0;

        emitRibbon(
          paths,
          seg,
          isInsideSecondWhite,
          whiteStart,
          whiteEnd,
          widenStart,
          widenEnd,
          seg === 0 ? 0.72 : 0.66,
          0.64,
        );
      }
    }

    r.geometry.setDrawRange(0, q * VERTS_PER_QUAD);
    r.posAttr.needsUpdate = true;
    r.alpAttr.needsUpdate = true;
    r.acrAttr.needsUpdate = true;
    r.aloAttr.needsUpdate = true;
    r.wmAttr.needsUpdate = true;
    r.tntAttr.needsUpdate = true;

    // Update the soft spectral light strip on the left face of the hole board when active.
    if (boardGlowRef.current) {
      const hits = extractBoardHits(preBoardTrace ?? trace);
      if (hits.active && hits.yMax > hits.yMin + 0.01) {
        const pad = 0.24;
        const yBottom = hits.yMin - pad;
        const h = hits.yMax - hits.yMin + pad * 2;
        const w = 0.42;
        const cy = (hits.yMin + hits.yMax) * 0.5;
        const holeV = clamp01((hits.holeY - yBottom) / h);
        const holeR = BOARD.holeRadius + 0.025;
        boardGlowRef.current.visible = true;
        boardGlowRef.current.position.set(BOARD.x - 0.048, cy, 0);
        boardGlowRef.current.scale.set(w, h, 1);
        if (r.boardMaterial.uniforms.uOpacity) r.boardMaterial.uniforms.uOpacity.value = 0.94;
        if (r.boardMaterial.uniforms.uAspect) r.boardMaterial.uniforms.uAspect.value = h / w;
        if (r.boardMaterial.uniforms.uHoleV) r.boardMaterial.uniforms.uHoleV.value = holeV;
        if (r.boardMaterial.uniforms.uHoleRadiusU) r.boardMaterial.uniforms.uHoleRadiusU.value = holeR / w;
        if (r.boardMaterial.uniforms.uHoleRadiusV) r.boardMaterial.uniforms.uHoleRadiusV.value = holeR / h;
      } else {
        boardGlowRef.current.visible = false;
        if (r.boardMaterial.uniforms.uOpacity) r.boardMaterial.uniforms.uOpacity.value = 0;
      }
    }
  });

  return (
    <group name="newton-colour-fan">
      <mesh geometry={res.geometry} material={res.fanMaterial} frustumCulled={false} renderOrder={5} />

      {/* Soft spectral light painted onto the left face of the hole board when blocking rays */}
      <mesh
        ref={boardGlowRef}
        visible={false}
        rotation={[0, -Math.PI * 0.5, 0]}
        renderOrder={6}
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={res.boardMaterial} attach="material" />
      </mesh>
    </group>
  );
}
