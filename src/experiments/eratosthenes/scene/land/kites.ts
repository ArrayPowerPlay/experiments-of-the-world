/**
 * Two black kites that circle in the warm air far to the left, behind the slab and away from sticks and sun. They hardly beat their
 * wings: they lean into the turn and steer with their forked tails. The path is a pure function of time.
 */
import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, Vector3,
} from 'three';
import { PALETTE } from '../../../../scene/look';
import type { LifePart } from '../../../../scene/life/lifePart';

const COUNT = 2;
/** Middle and size of the circles. */
const AIR = { x: -8.6, y: 4.1, z: -6.2, radius: 1.7 } as const;

/** Fills `out` with the place of kite `index` at `t` seconds. */
export function kiteAt(index: number, t: number, out: Vector3): Vector3 {
  const angle = (index === 0 ? 0.23 : 0.197) * t + index * 2.6 + 0.15 * Math.sin(t * 0.13 + index);
  const radius = AIR.radius + 0.5 * index + 0.35 * Math.sin(t * 0.091 + index * 2);
  return out.set(
    AIR.x + 0.8 * Math.sin(t * 0.037 + index) + Math.cos(angle) * radius,
    AIR.y + 0.75 * index + 0.45 * Math.sin(t * 0.071 + index * 1.9),
    AIR.z - Math.sin(angle) * radius,
  );
}

/** A kite 0.9 across that flies towards +z: slim body, long fingered wings, forked tail. */
function buildKite(): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const [brown, dark, pale] = [new Color(PALETTE.woodDark).multiplyScalar(0.75), new Color(PALETTE.walnutDark), new Color(PALETTE.ropeDark)];
  /** One triangle in one colour. */
  const face = (color: Color, ...points: readonly (readonly [number, number, number])[]): void => {
    for (const p of points) {
      positions.push(...p);
      colors.push(color.r, color.g, color.b);
    }
  };
  const rings = [[0.2, 0.003], [0.17, 0.02], [0.12, 0.028], [0, 0.036], [-0.12, 0.022], [-0.2, 0.008]] as const;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < 6; j++) {
    const [[z0, r0], [z1, r1]] = [rings[i] ?? [0, 0], rings[i + 1] ?? [0, 0]];
    const at = (k: number, r: number, z: number) => [Math.cos((k / 6) * Math.PI * 2) * r, Math.sin((k / 6) * Math.PI * 2) * r, z] as const;
    const color = i < 2 ? pale : brown;
    face(color, at(j, r0, z0), at(j + 1, r0, z0), at(j + 1, r1, z1));
    face(color, at(j, r0, z0), at(j + 1, r1, z1), at(j, r1, z1));
  }
  for (const s of [-1, 1]) {
    const at = (x: number, z: number, y: number) => [s * x, y, z] as const;
    const [a, b, c, d] = [at(0.02, 0.09, 0.012), at(0.2, 0.13, 0.045), at(0.2, -0.03, 0.04), at(0.02, -0.07, 0.01)];
    face(brown, a, b, c);
    face(brown, a, c, d);
    const [e, g] = [at(0.33, 0.085, 0.055), at(0.32, -0.03, 0.05)];
    face(brown, b, e, g);
    face(pale, b, g, c);
    // Five spread fingers at the tip.
    for (let f = 0; f < 5; f++) {
      const turn = 0.5 - f * 0.27;
      const root = at(0.325, 0.08 - f * 0.024, 0.054);
      const next = at(0.325, 0.056 - f * 0.024, 0.053);
      face(dark, root, at(0.33 + 0.13 * Math.cos(turn), 0.066 - f * 0.024 + 0.13 * Math.sin(turn) - 0.03, 0.085), next);
    }
    face(brown, at(0, -0.17, 0.004), at(0.035, -0.18, 0.004), at(0.085, -0.34, 0.002));
    face(brown, at(0, -0.17, 0.004), at(0.085, -0.34, 0.002), at(0, -0.29, 0.004));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Creates the kites. */
export function createKites(): LifePart {
  const geometry = buildKite();
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide, flatShading: true });
  const object = new InstancedMesh(geometry, material, COUNT);
  object.name = 'kites';
  object.frustumCulled = false;
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  const [now, next, forward, right, up, matrix] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Matrix4()];
  return {
    object,
    update({ time }) {
      for (let i = 0; i < COUNT; i++) {
        kiteAt(i, time, now);
        forward.subVectors(kiteAt(i, time + 0.1, next), now).normalize();
        // Leans towards the middle of the circle and rocks a little in the air.
        up.set(AIR.x - now.x, 0, AIR.z - now.z).normalize().multiplyScalar(0.45 + 0.1 * Math.sin(time * 0.63 + i * 3));
        up.y += 1;
        right.crossVectors(up, forward).normalize();
        up.crossVectors(forward, right);
        matrix.makeBasis(right, up, forward).setPosition(now);
        object.setMatrixAt(i, matrix);
      }
      object.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}
