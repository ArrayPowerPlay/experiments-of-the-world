/** Cannonball: dark cast iron with sand-mould pits, a faint casting seam and places worn shiny by hands and racks. */
import { MeshStandardMaterial, SphereGeometry } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import type { ObjectParts } from './materials';
import { fbm, noise, scatter, smooth, type ScatterHit } from './noise';
import type { Steps } from './steps';
import { paintBall, rgb, setColour, shade, tint, type Paint } from './surface';

const IRON = rgb('#5d5c5e');
const WORN = rgb('#8f8b86');
const RUST = rgb(PALETTE.ironRust);
const hit: ScatterHit = { distance: 0, second: 0, id: 0 };

/** Paints cast iron for one direction. */
function paintIron(x: number, y: number, z: number, out: Paint): void {
  const grain = fbm(x * 9 + 3, y * 9, z * 9, 4);
  const wear = smooth(0.5, 0.68, fbm(x * 1.7 + 8, y * 1.7, z * 1.7 + 2, 3));
  setColour(out, IRON);
  shade(out, 0.72 + 0.5 * grain);
  tint(out, WORN, wear * 0.5);
  out.roughness = 0.62 - 0.26 * wear + 0.2 * (grain - 0.5);
  out.height = 0.012 * grain + 0.0016 * noise(x * 70, y * 70, z * 70);
  // Pits left by the sand mould: only some of the scattered points make one, in different sizes.
  scatter(x * 8, y * 8, z * 8, hit);
  const size = hit.id > 0.74 ? 0.1 + 0.95 * (hit.id - 0.74) : 0;
  if (size > 0) {
    const pit = smooth(size, size * 0.3, hit.distance * (0.75 + 0.6 * noise(x * 26, y * 26, z * 26)));
    out.height -= 0.013 * pit;
    shade(out, 1 - 0.4 * pit);
    tint(out, RUST, 0.35 * pit);
    out.roughness += 0.3 * pit;
  }
  tint(out, RUST, 0.22 * smooth(0.55, 0.75, fbm(x * 3, y * 3 + 4, z * 3, 3)) * (1 - wear));
  // The seam between the two halves of the mould, filed down but still there. It runs slightly tilted.
  const across = x * 0.22 + y * 0.93 - z * 0.294;
  const seam = smooth(0.022, 0.006, Math.abs(across)) * smooth(0.3, 0.7, noise(x * 5 + 2, y * 5, z * 5));
  out.height += 0.006 * seam;
  tint(out, WORN, 0.3 * seam);
  out.roughness -= 0.12 * seam;
}

/** Builds the cannonball with the given radius. */
export function* buildCannonball(radius: number): Steps<ObjectParts> {
  const maps = yield* paintBall(1024, paintIron);
  const material = new MeshStandardMaterial({ ...MATERIALS.iron, ...maps, color: '#ffffff', roughness: 1, metalness: 0.72 });
  return {
    solid: [{ geometry: new SphereGeometry(radius, 80, 48), material }],
    ghost: [{ geometry: new SphereGeometry(radius, 32, 20), look: { map: maps.map, tone: '#565355' } }],
  };
}
