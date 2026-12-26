/**
 * A faint dashed gold-amber ribbon running along the front upper edge of the ground while the
 * third city is present. It runs under Syene and Alexandria and goes on along the tilted third block, so
 * the visitor sees that all three stand on one curving Earth. Drawn as a pure function of
 * `view.third` (no timers) and hidden completely when `view.third <= 0`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three';
import { view } from '../hands/hands';
import { ANGLE_GOLD } from '../sun/gold';
import { buildEarthCurveSamples, CURVE_LIFT, type EarthCurveSamples } from './earthCurve';

/** Half-height of the dashed ribbon (scene units), sized to stay readable at 390x844 and quiet at 1440x900. */
const RIBBON_HALF = 0.052;
/** Dash and gap cycle lengths along the curve (scene units). */
const DASH_LEN = 0.36;
const GAP_LEN = 0.2;
const CYCLE_LEN = DASH_LEN + GAP_LEN;
/** Opacity so the amber-bronze line reads clearly on pale sunlit sand without competing with the wedges. */
const CURVE_OPACITY = 0.88;
/** Deep amber blended from the shared angle gold palette so it stays visible against pale sand. */
const CURVE_COLOR = new Color(ANGLE_GOLD.fill).lerp(new Color(ANGLE_GOLD.edge), 0.58);

/** Builds a flat dashed ribbon geometry facing the camera (+z) for the full curve, with nothing between the blocks. */
function buildDashGeometry({ points, cumLength, gapStartIndex }: EarthCurveSamples): {
  geometry: BufferGeometry;
  dashEndLength: number[];
} {
  const positions: number[] = [];
  const indices: number[] = [];
  const dashEndLength: number[] = [];
  let vertexCount = 0;

  for (let i = 0; i < points.length - 1; i++) {
    if (i === gapStartIndex) continue;
    const startLen = cumLength[i]!;
    const mod = startLen % CYCLE_LEN;
    // Skip gap segments.
    if (mod >= DASH_LEN) continue;

    const a = points[i]!;
    const b = points[i + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 1e-6) continue;
    // Unit normal in the xy plane pointing upward from the ground curve.
    const nx = (-dy / segLen) * RIBBON_HALF;
    const ny = (dx / segLen) * RIBBON_HALF;
    const ay = a.y + CURVE_LIFT;
    const by = b.y + CURVE_LIFT;

    positions.push(
      a.x - nx, ay - ny, a.z,
      a.x + nx, ay + ny, a.z,
      b.x - nx, by - ny, b.z,
      b.x + nx, by + ny, b.z,
    );
    indices.push(
      vertexCount, vertexCount + 2, vertexCount + 3,
      vertexCount, vertexCount + 3, vertexCount + 1,
    );
    vertexCount += 4;
    dashEndLength.push(cumLength[i + 1]!);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return { geometry, dashEndLength };
}

/** Dashed curve along the front edge under Syene, Alexandria, and the third city. */
export function EarthCurve() {
  const meshRef = useRef<Mesh>(null);
  const { geometry, dashEndLength, totalLength } = useMemo(() => {
    const samples = buildEarthCurveSamples();
    const built = buildDashGeometry(samples);
    return { ...built, totalLength: samples.totalLength };
  }, []);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        color: CURVE_COLOR,
        transparent: true,
        opacity: CURVE_OPACITY,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const progress = view.third;
    if (progress <= 0) {
      mesh.visible = false;
      geometry.setDrawRange(0, 0);
      return;
    }
    mesh.visible = true;
    const target = progress * totalLength;
    let quadCount = 0;
    for (let i = 0; i < dashEndLength.length; i++) {
      if (dashEndLength[i]! <= target) quadCount = i + 1;
      else break;
    }
    geometry.setDrawRange(0, quadCount * 6);
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} visible={false} renderOrder={4} name="earth curve" />;
}
