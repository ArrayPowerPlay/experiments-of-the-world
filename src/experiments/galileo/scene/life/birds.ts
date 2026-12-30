/**
 * Three small birds that come now and then, circle the tower a few times, alternate wing beats with long glides, and leave again.
 * While the imagined world stands beside the tower they rise over it instead of flying through the parchment.
 * The path is a pure function of time; the wings bend in the shader at the shoulder and again at the wrist.
 */
import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, Matrix4,
  MeshStandardMaterial, Vector3,
} from 'three';
import { PALETTE } from '../../../../scene/look';
import { lessonStore } from '../../lesson/lessonStore';
import { stepSpring } from '../../../../scene/motion/dampedSpring';
import type { LifePart } from '../../../../scene/life/lifePart';

const BIRDS = 3;
const TAU = Math.PI * 2;
/** Seconds between two visits, and how long a visit lasts (coming and leaving included). */
const VISIT_EVERY = 71;
const VISIT_LENGTH = 47;
const COMING = 7;
/** Middle of the circles: between tower and lanes, so the birds go round everything. */
const CENTRE = { x: -0.4, z: -0.6 };

/** Way over the imagined world: how much higher, and between which x the birds climb (they are up before the frame at 3.6 begins). */
const DETOUR = { rise: 4.9, fromX: -4.6, toX: 3.1 };
/** How quickly the birds take up the detour and give it up again, 1/s. The scroll needs a moment to leave, so they wait for it. */
const DETOUR_RATE = { on: 2.4, off: 1 };

/** Where a bird is and how its wings move. */
export interface BirdPose {
  position: Vector3;
  /** 0 = away, 1 = fully here. */
  presence: number;
  flapPhase: number;
  /** Size of the wing beat in radians; near zero while gliding. */
  flapSize: number;
}

/** Creates a pose to be reused every frame. */
export function createBirdPose(): BirdPose {
  return { position: new Vector3(), presence: 0, flapPhase: 0, flapSize: 0 };
}

/** Smooth step from 0 to 1. */
function smooth(x: number): number {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
}

/** Fills `out` with the pose of bird `index` at `t` seconds; `detour` 0 to 1 lifts the path over the imagined world. Allocates nothing. */
export function birdPoseAt(index: number, t: number, out: BirdPose, detour = 0): BirdPose {
  // The first visit begins a few seconds after the page opens; birds follow each other.
  const s = (((t - 4 - index * 0.9) % VISIT_EVERY) + VISIT_EVERY) % VISIT_EVERY;
  out.presence = smooth(s / COMING) * smooth((VISIT_LENGTH - s) / COMING);
  const angle = -(0.27 * t + index * 0.42 + 0.1 * Math.sin(t * 0.31 + index * 2));
  const radius = 6.3 + index * 0.35 + 0.5 * Math.sin(t * 0.23 + index * 2.1) + 5 * (1 - out.presence);
  out.position.set(
    CENTRE.x + Math.cos(angle) * radius,
    10.6 + index * 0.55 + 0.7 * Math.sin(t * 0.37 + index * 1.9) + 2.5 * (1 - out.presence),
    CENTRE.z + Math.sin(angle) * radius,
  );
  out.position.y += detour * DETOUR.rise * smooth((out.position.x - DETOUR.fromX) / (DETOUR.toX - DETOUR.fromX));
  const effort = smooth(0.5 + 1.4 * Math.sin(t * 0.8 + index * 2.6));
  out.flapPhase = (t * TAU * 2.3 + index * 1.7) % TAU;
  out.flapSize = 0.06 + 0.62 * effort;
  return out;
}

/** Builds a smooth sculpted bird 0.98 units across, flying towards +z: rounded body, forked tail, curved swept wings. */
function buildBird(): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const back = new Color(PALETTE.iron);
  const belly = new Color(PALETTE.paper).lerp(new Color(PALETTE.stoneLight), 0.25);
  const wing = new Color(PALETTE.iron).lerp(new Color(PALETTE.stoneDark), 0.36);
  const hand = wing.clone().lerp(back, 0.42);
  const beak = new Color(PALETTE.woodDark);
  /** Adds one triangle with per-vertex colours so tones blend softly across body and wings. */
  const face = (
    a: readonly [number, number, number], ca: Color,
    b: readonly [number, number, number], cb: Color,
    c: readonly [number, number, number], cc: Color,
  ): void => {
    positions.push(...a, ...b, ...c);
    colors.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  };
  // Body: 10-sided smooth lofted rings from beak tip to tail base.
  const sides = 10;
  const rings = [
    [0.24, 0.002, 0.002],
    [0.20, 0.012, 0.011],
    [0.16, 0.028, 0.024],
    [0.10, 0.036, 0.033],
    [0.02, 0.044, 0.038],
    [-0.08, 0.035, 0.030],
    [-0.19, 0.014, 0.012],
  ] as const;
  for (let i = 0; i < rings.length - 1; i++) {
    const [z0, rx0, ry0] = rings[i] ?? [0, 0, 0];
    const [z1, rx1, ry1] = rings[i + 1] ?? [0, 0, 0];
    const bodyCol = (angle: number, ring: number) => {
      if (ring === 0) return beak;
      const lower = Math.sin(angle);
      return lower < -0.15 ? belly : back.clone().lerp(wing, Math.max(0, 0.35 + lower * 0.25));
    };
    for (let j = 0; j < sides; j++) {
      const [a, b] = [(j / sides) * TAU, ((j + 1) / sides) * TAU];
      const at = (angle: number, rx: number, ry: number, z: number) =>
        [Math.cos(angle) * rx, Math.sin(angle) * ry, z] as const;
      const p0a = at(a, rx0, ry0, z0);
      const p0b = at(b, rx0, ry0, z0);
      const p1a = at(a, rx1, ry1, z1);
      const p1b = at(b, rx1, ry1, z1);
      const c0a = bodyCol(a, i);
      const c0b = bodyCol(b, i);
      const c1a = bodyCol(a, i + 1);
      const c1b = bodyCol(b, i + 1);
      face(p0a, c0a, p0b, c0b, p1b, c1b);
      face(p0a, c0a, p1b, c1b, p1a, c1a);
    }
  }
  for (const s of [-1, 1]) {
    // Gently arched forked tail.
    face([0, 0.008, -0.15], back, [s * 0.018, 0.008, -0.15], back, [s * 0.075, 0.012, -0.32], hand);
    face([0, 0.008, -0.15], back, [s * 0.075, 0.012, -0.32], hand, [0, 0.01, -0.24], wing);
    // Smoothly cambered wing: 5 curved ribs from shoulder out to swept tip.
    const rib = (x: number, y: number, zLead: number, zTrail: number) => ({
      lead: [s * x, y, zLead] as const,
      mid: [s * x, y + 0.009, (zLead + zTrail) * 0.5 + 0.012] as const,
      trail: [s * x, y - 0.002, zTrail] as const,
    });
    const ribs = [
      rib(0.02, 0.018, 0.10, -0.075),
      rib(0.11, 0.028, 0.125, -0.055),
      rib(0.21, 0.032, 0.115, -0.042),
      rib(0.34, 0.024, 0.055, -0.052),
    ] as const;
    const ribColors = [back, wing, wing, hand] as const;
    for (let i = 0; i < ribs.length - 1; i++) {
      const a = ribs[i]!;
      const b = ribs[i + 1]!;
      const ca = ribColors[i]!;
      const cb = ribColors[i + 1]!;
      face(a.lead, ca, b.lead, cb, b.mid, cb);
      face(a.lead, ca, b.mid, cb, a.mid, ca);
      face(a.mid, ca, b.mid, cb, b.trail, cb);
      face(a.mid, ca, b.trail, cb, a.trail, ca);
    }
    const last = ribs[ribs.length - 1]!;
    const tip = [s * 0.49, 0.012, -0.095] as const;
    face(last.lead, hand, tip, back, last.mid, hand);
    face(last.mid, hand, tip, back, last.trail, hand);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Vertex code: turns the wing at the shoulder, and its outer half again at the wrist a moment later. */
const FLAP_GLSL = /* glsl */ `
#include <begin_vertex>
{
  float reach = max(abs(position.x) - 0.02, 0.0);
  if (abs(position.x) > 0.1) {
    float inner = min(reach, 0.15);
    float outer = reach - inner;
    float a = 0.12 + aFlap.y * sin(aFlap.x);
    float b = a * 0.35 - 0.05 + aFlap.y * 1.15 * sin(aFlap.x - 1.0);
    transformed.x = sign(position.x) * (0.02 + inner * cos(a) + outer * cos(b));
    transformed.y += inner * sin(a) + outer * sin(b);
  }
}`;

/** Creates the birds. */
export function createBirds(): LifePart {
  const geometry = buildBird();
  const flap = new InstancedBufferAttribute(new Float32Array(BIRDS * 2), 2).setUsage(DynamicDrawUsage);
  geometry.setAttribute('aFlap', flap);
  // Smooth shading across the curved wing and rounded torso avoids a folded-paper look.
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: DoubleSide, flatShading: false });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFlap;')
      .replace('#include <begin_vertex>', FLAP_GLSL);
  };
  const object = new InstancedMesh(geometry, material, BIRDS);
  object.name = 'birds';
  object.frustumCulled = false;
  object.instanceMatrix.setUsage(DynamicDrawUsage);

  const [now, next] = [createBirdPose(), createBirdPose()];
  const detour = { value: 0, velocity: 0 };
  let before: number | null = null;
  const [forward, right, up, matrix] = [new Vector3(), new Vector3(), new Vector3(), new Matrix4()];
  return {
    object,
    update({ time }) {
      const isOn = lessonStore.getState().imagined;
      stepSpring(detour, isOn ? 1 : 0, isOn ? DETOUR_RATE.on : DETOUR_RATE.off, 1, time - (before ?? time));
      before = time;
      let seen = false;
      for (let i = 0; i < BIRDS; i++) {
        birdPoseAt(i, time, now, detour.value);
        birdPoseAt(i, time + 0.05, next, detour.value);
        seen ||= now.presence > 0;
        forward.subVectors(next.position, now.position).normalize();
        // Lean into the turn: tip the bird's "up" towards the middle of the circle.
        up.set(CENTRE.x - now.position.x, 0, CENTRE.z - now.position.z).normalize().multiplyScalar(0.42);
        up.y += 1;
        right.crossVectors(up, forward).normalize();
        up.crossVectors(forward, right);
        matrix.makeBasis(right, up, forward).scale(next.position.setScalar(now.presence));
        matrix.setPosition(now.position);
        object.setMatrixAt(i, matrix);
        flap.setXY(i, now.flapPhase, now.flapSize);
      }
      object.visible = seen;
      object.instanceMatrix.needsUpdate = flap.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}
