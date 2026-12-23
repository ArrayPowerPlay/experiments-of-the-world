/**
 * Table tennis ball: thin matte celluloid. A soft light shines through it, the outline is a little denser (which also
 * keeps it readable against a pale sky), a hair-thin seam joins the halves and a small printed stamp makes it familiar.
 */
import { MeshStandardMaterial, SphereGeometry } from 'three';
import { makeThin, type ObjectParts } from './materials';
import { fbm, noise, smooth } from './noise';
import type { Steps } from './steps';
import { paintBall, rgb, setColour, shade, tint, type Paint } from './surface';

const CELLULOID = rgb('#fbf7ec');
const SEAM = rgb('#c9b998');
const INK = rgb('#2f4a78');
/** Stamp centre: the point of the ball that faces the visitor, a little to the right and up. */
const STAMP = { yaw: 0.35, pitch: 0.12 };

/** How far (negative = inside) a point is from the edge of a five-pointed star of the given size. */
function starEdge(x: number, y: number, size: number): number {
  const sector = (2 * Math.PI) / 5;
  const angle = Math.atan2(x, y);
  const folded = Math.abs(angle - sector * Math.round(angle / sector));
  const r = Math.hypot(x, y);
  // Straight edge from an outer point (angle 0) to an inner corner (angle 36 degrees).
  const inner = size * 0.42, half = sector / 2;
  const ex = Math.sin(half) * inner, ey = Math.cos(half) * inner - size;
  return ((ey * -(Math.sin(folded) * r) + ex * (Math.cos(folded) * r - size)) / Math.hypot(ex, ey));
}

/** Ink coverage 0..1 of the stamp: three stars in a row over a thin line, inside an oval ring. */
function stamp(x: number, y: number, z: number): number {
  const cy = Math.cos(STAMP.yaw), sy = Math.sin(STAMP.yaw), cp = Math.cos(STAMP.pitch), sp = Math.sin(STAMP.pitch);
  const sx = x * cy - z * sy, away = x * sy + z * cy;
  const sv = y * cp - away * sp;
  if (away * cp + y * sp < 0.5) return 0;
  const soft = 0.006;
  let ink = smooth(0.012 + soft, 0.012 - soft, Math.abs(Math.hypot(sx, sv * 1.5) - 0.46) );
  for (let i = -1; i <= 1; i += 1) ink = Math.max(ink, smooth(soft, -soft, starEdge(sx - i * 0.22, sv - 0.03, 0.115)));
  if (Math.abs(sx) < 0.2) ink = Math.max(ink, smooth(0.01 + soft, 0.01 - soft, Math.abs(sv + 0.15)));
  return ink;
}

/** Paints celluloid for one direction. */
function paintCelluloid(x: number, y: number, z: number, out: Paint): void {
  const cloud = fbm(x * 3, y * 3, z * 3 + 6, 3);
  const grain = noise(x * 60, y * 60, z * 60);
  setColour(out, CELLULOID);
  shade(out, 0.965 + 0.05 * cloud);
  out.roughness = 0.6 + 0.12 * grain;
  out.height = 0.0012 * grain;
  const seam = smooth(0.014, 0.004, Math.abs(x * 0.2 + y * 0.77 - z * 0.606));
  tint(out, SEAM, 0.6 * seam);
  out.height += 0.003 * seam;
  // Slightly worn ink.
  tint(out, INK, 0.86 * stamp(x, y, z) * smooth(0.02, 0.16, grain));
}

/** Builds the table tennis ball with the given radius. */
export function* buildPingPongBall(radius: number): Steps<ObjectParts> {
  const maps = yield* paintBall(1024, paintCelluloid);
  const material = makeThin(new MeshStandardMaterial({ ...maps, roughness: 1, metalness: 0 }), { through: 0.5, edge: 0.7 });
  return {
    solid: [{ geometry: new SphereGeometry(radius, 64, 40), material }],
    ghost: [{ geometry: new SphereGeometry(radius, 32, 20), look: { map: maps.map } }],
  };
}
