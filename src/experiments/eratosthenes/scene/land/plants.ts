/** Plants of the scene, built like a model maker would: date palms, firs for the cool north, papyrus and tufts of dry grass. */
import { Color, Vector3, type BufferGeometry } from 'three';
import { PALETTE } from '../../../../scene/look';
import { PlantBuilder } from '../../../../scene/life/plantBuilder';
import type { PlantMotion } from '../../../../scene/life/windMaterial';
import { createRandom } from '../../../../scene/random';

/** How the plants answer the wind. */
export const PALM_MOTION: PlantMotion = { height: 1.6, bend: 0.13, curve: 1.7, flutter: 0.012, lag: 0.5, sheen: 0 };
export const FIR_MOTION: PlantMotion = { height: 1.5, bend: 0.07, curve: 1.7, flutter: 0.004, lag: 0.5, sheen: 0 };
export const REED_MOTION: PlantMotion = { height: 1, bend: 0.42, curve: 1.6, flutter: 0.004, lag: 0.05, sheen: 0.3 };

/** Date palm, 1.6 tall: slim ringed trunk, a crown of arching feathers, and dates. About 1,100 triangles. */
export function buildPalm(): BufferGeometry {
  const random = createRandom(51);
  const plant = new PlantBuilder();
  const crown = new Vector3(0.1, 1.24, 0.02);
  const [barkDark, barkLight] = [new Color(PALETTE.woodDark), new Color(PALETTE.ropeDark)];
  const trunk = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    return new Vector3(0.1 * t * t, -0.08 + (crown.y + 0.08) * t, 0.02 * Math.sin(t * 3));
  });
  // Every second ring stands out: the stumps of old leaves.
  plant.branch(trunk, trunk.map((_, i) => 0.052 - 0.018 * (i / 11) + (i % 2 ? 0.007 : 0) + (i === 0 ? 0.02 : 0)), 7, (v) => barkDark.clone().lerp(barkLight, Math.round(v * 11) % 2 ? 0.9 : 0.25));

  const [dark, light, tip, dry] = [new Color(PALETTE.palmDark), new Color(PALETTE.palm), new Color(PALETTE.papyrus), new Color(PALETTE.ropeDark)];
  const up = new Vector3(0, 1, 0);
  const fronds = 21;
  for (let f = 0; f < fronds; f++) {
    // From upright young leaves in the middle to hanging old ones outside.
    const age = f / (fronds - 1);
    const a = f * 2.39996 + 0.3 * random();
    const out = new Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new Vector3(-out.z, 0, out.x);
    const length = 0.5 + 0.12 * random() - 0.1 * age * age;
    const rise = 1.15 - 1.35 * age;
    const spine = (t: number): Vector3 =>
      crown.clone().addScaledVector(out, length * (t * (0.55 + 0.4 * age) + 0.1 * t * t)).addScaledVector(up, length * (rise * t - (0.75 + 0.35 * age) * t * t));
    const body = dark.clone().lerp(light, 0.55 + 0.45 * (1 - age)).lerp(dry, age > 0.92 ? 0.8 : 0);
    const phase = random() * 6.28;
    const steps = 11;
    for (let i = 0; i < steps; i++) {
      const [t0, t1] = [i / steps, (i + 1) / steps];
      const [p0, p1] = [spine(t0), spine(t1)];
      const along = p1.clone().sub(p0).normalize();
      const face = side.clone().cross(along).normalize();
      if (face.y < 0) face.negate();
      const n = face.clone().multiplyScalar(0.6).addScaledVector(up, 0.5).addScaledVector(out, 0.25).normalize();
      // Midrib.
      const rib = body.clone().lerp(tip, 0.5);
      const w = 0.007 * (1 - 0.7 * t0);
      plant.vertex(p0.clone().addScaledVector(side, -w), n, rib, t0 * 0.6, phase);
      plant.vertex(p0.clone().addScaledVector(side, w), n, rib, t0 * 0.6, phase);
      plant.vertex(p1, n, rib, t1 * 0.6, phase);
      // Two leaflets on each side, longest in the middle, drooping.
      const reach = 0.17 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * t0)) ** 0.7 + 0.02;
      for (const s of [-1, 1]) for (const half of [0.05, 0.55]) {
        const root = p0.clone().lerp(p1, half);
        const end = root.clone().addScaledVector(side, s * reach).addScaledVector(along, reach * 0.62).addScaledVector(up, -reach * (0.3 + 0.2 * random()));
        const foot = root.clone().addScaledVector(along, 0.03);
        const shade = 0.72 + 0.28 * random();
        plant.vertex(root, n, body.clone().multiplyScalar(0.62), t0 * 0.6, phase);
        plant.vertex(foot, n, body.clone().multiplyScalar(0.7), t0 * 0.6, phase);
        plant.vertex(end, n, body.clone().lerp(tip, 0.45).multiplyScalar(shade), 0.5 + 0.5 * t0, phase + half);
      }
    }
  }
  // Bunches of dates under the crown.
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6 + 0.4;
    const at = crown.clone().add(new Vector3(Math.cos(a) * 0.07, -0.09, Math.sin(a) * 0.07));
    plant.branch([crown.clone(), at.clone(), at.clone().add(new Vector3(0, -0.07, 0))], [0.006, 0.028, 0.004], 6, (v) => new Color(PALETTE.brassDark).lerp(new Color(PALETTE.terracotta), v));
  }
  return plant.build();
}

/** Fir, 1.5 tall: storeys of drooping boughs. About 700 triangles. */
export function buildFir(): BufferGeometry {
  const random = createRandom(52);
  const plant = new PlantBuilder();
  const [dark, light] = [new Color(PALETTE.leafDark), new Color(PALETTE.cypress).lerp(new Color(PALETTE.leaf), 0.4)];
  plant.branch([new Vector3(0, -0.08, 0), new Vector3(0, 0.4, 0), new Vector3(0, 1.4, 0)], [0.05, 0.035, 0.01], 6, () => new Color(PALETTE.woodDark));
  const storeys = 13;
  for (let s = 0; s < storeys; s++) {
    const t = s / (storeys - 1);
    const y = 0.2 + 1.22 * t;
    const reach = 0.36 * (1 - t) ** 0.85 + 0.03;
    const boughs = Math.round(15 - 8 * t);
    for (let i = 0; i < boughs; i++) {
      const a = ((i + 0.5 * (s % 2) + 0.4 * random()) / boughs) * Math.PI * 2;
      const out = new Vector3(Math.cos(a), 0, Math.sin(a));
      const side = new Vector3(-out.z, 0, out.x).multiplyScalar(reach * 0.36);
      const root = new Vector3(0, y + 0.08, 0);
      const middle = out.clone().multiplyScalar(reach * 0.62).setY(y + 0.03);
      const end = out.clone().multiplyScalar(reach * (0.9 + 0.25 * random())).setY(y - 0.1 * (1 - 0.6 * t));
      const n = out.clone().multiplyScalar(0.8).setY(0.7).normalize();
      const tone = 0.7 + 0.5 * random();
      const [inner, outer] = [dark.clone().multiplyScalar(0.55), dark.clone().lerp(light, 0.8).multiplyScalar(tone)];
      const phase = random() * 6.28;
      for (const edge of [side, side.clone().negate()]) {
        plant.vertex(root, n, inner, 0, phase);
        plant.vertex(middle.clone().add(edge), n, outer.clone().multiplyScalar(0.8), 0.5, phase);
        plant.vertex(end, n, outer, 1, phase);
      }
    }
  }
  return plant.build();
}

/** Papyrus, 1 tall before scaling: bent stems with a green brush on top. About 110 triangles. */
export function buildPapyrus(): BufferGeometry {
  const random = createRandom(53);
  const plant = new PlantBuilder();
  const [stem, brush, straw] = [new Color(PALETTE.palmDark), new Color(PALETTE.papyrus), new Color(PALETTE.grassLight)];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const out = new Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new Vector3(-out.z, 0, out.x);
    const height = 0.62 + 0.36 * random();
    const foot = out.clone().multiplyScalar(0.05 + 0.2 * random());
    const top = foot.clone().addScaledVector(out, 0.16 + 0.12 * random()).setY(height);
    const n = out.clone().multiplyScalar(0.4).setY(1).normalize();
    const phase = random() * 6.28;
    plant.vertex(foot.clone().addScaledVector(side, -0.018), n, stem, 0, phase);
    plant.vertex(foot.clone().addScaledVector(side, 0.018), n, stem, 0, phase);
    plant.vertex(top, n, stem.clone().lerp(brush, 0.6), 0.6, phase);
    for (let k = 0; k < 9; k++) {
      const b = (k / 9) * Math.PI * 2 + random();
      const ray = new Vector3(Math.cos(b), 0.35 + 0.7 * random(), Math.sin(b)).normalize();
      const end = top.clone().addScaledVector(ray, 0.13 + 0.05 * random());
      const across = new Vector3(-ray.z, 0, ray.x).multiplyScalar(0.022);
      plant.vertex(top, n, brush.clone().multiplyScalar(0.8), 0.6, phase);
      plant.vertex(end.clone().add(across), n, brush.clone().lerp(straw, random() * 0.7), 1, phase);
      plant.vertex(end.clone().sub(across), n, brush, 1, phase);
    }
  }
  return plant.build();
}

/** Tuft, 1 tall before scaling: a few blades, dark at the foot. White, so every copy can have its own colour. 8 triangles. */
export function buildTuft(): BufferGeometry {
  const random = createRandom(54);
  const plant = new PlantBuilder();
  const [foot, tip] = [new Color('#ffffff').multiplyScalar(0.55), new Color('#fff3cf').multiplyScalar(1.2)];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + random();
    const out = new Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new Vector3(-out.z, 0, out.x).multiplyScalar(0.07);
    const root = out.clone().multiplyScalar(0.05 + 0.35 * random());
    const end = root.clone().addScaledVector(out, 0.2 + 0.4 * random()).setY(0.6 + 0.4 * random());
    const n = new Vector3(0, 1, 0).addScaledVector(out, 0.35).normalize();
    const phase = random() * 6.28;
    plant.vertex(root.clone().sub(side), n, foot, 0, phase);
    plant.vertex(root.clone().add(side), n, foot, 0, phase);
    plant.vertex(end, n, tip, 1, phase);
  }
  return plant.build();
}
