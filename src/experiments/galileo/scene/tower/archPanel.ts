/**
 * A stone panel with a round-arched opening: the building block of every storey. The opening is either an arcade arch that
 * stands on columns (open below) or a window with a sill. The arch edge can carry a stepped, bevelled moulding.
 *
 * Everything is measured on rays from the middle of the arch, so the hole and the box around it always match.
 * Own space of a point: along the wall, up, outwards.
 */
import type { MeshBuilder, Point } from './meshBuilder';

/** Shape and colours of one panel. */
export interface ArchPanel {
  readonly halfWidth: number;
  readonly top: number;
  /** Height where the round part of the arch begins. */
  readonly springY: number;
  readonly holeRadius: number;
  /** Lower edge of the panel; only for windows. */
  readonly bottom?: number;
  /** Lower edge of the window; leave out for an arcade arch. */
  readonly sill?: number;
  /** Position of the front and back faces, outwards. */
  readonly front: number;
  readonly back: number;
  /** Number of steps around the half circle. */
  readonly arcSteps: number;
  /** Section of the moulding from the edge of the hole: [distance from the edge, position outwards]. */
  readonly mould: readonly (readonly [number, number])[];
  /** Straight strips between moulding and box; more follow the round wall better. */
  readonly wallSteps?: number;
  readonly tones: {
    readonly wall: string;
    /** Leave out the inside of the opening or the back when another part covers it. */
    readonly reveal?: string;
    readonly back?: string;
    /** Colour of the moulding, by strip and by position around the arch: 0 right foot, 1 left foot. */
    readonly mould: (strip: number, along: number) => string;
  };
}

/** Distance from the arch centre to a box reaching `halfWidth` sideways, `up` above and `down` below. */
export function boxDistance(angle: number, halfWidth: number, up: number, down: number): number {
  const c = Math.abs(Math.cos(angle));
  const s = Math.sin(angle);
  const side = c > 1e-9 ? halfWidth / c : Infinity;
  const level = s > 1e-9 ? up / s : s < -1e-9 ? down / -s : Infinity;
  return Math.min(side, level);
}

/** Distance from the arch centre to the edge of the hole, widened by `offset`. */
export function holeDistance(angle: number, panel: ArchPanel, offset: number): number {
  const radius = panel.holeRadius + offset;
  if (Math.sin(angle) >= -1e-9 || panel.sill === undefined) return radius;
  return boxDistance(angle, radius, radius, panel.springY - panel.sill + offset);
}

/** The ray directions used by a panel, rising; they include every corner of the box and of the hole. */
export function panelAngles(panel: ArchPanel): number[] {
  const { halfWidth, springY, top, sill, holeRadius } = panel;
  const angles = Array.from({ length: panel.arcSteps + 1 }, (_, i) => (i / panel.arcSteps) * Math.PI);
  const mirror = (a: number) => angles.push(a, Math.PI - a);
  mirror(Math.atan2(top - springY, halfWidth));
  if (sill !== undefined) {
    mirror(-Math.atan2(springY - (panel.bottom ?? 0), halfWidth));
    mirror(-Math.atan2(springY - sill, holeRadius));
    angles.push(-Math.PI / 2, (3 * Math.PI) / 2);
  }
  angles.sort((a, b) => a - b);
  return angles.filter((a, i) => i === 0 || a - angles[i - 1]! > 1e-5);
}

/** Adds the front, back, reveal and moulding of a panel to a mesh. */
export function addArchPanel(builder: MeshBuilder, panel: ArchPanel): void {
  const { halfWidth, springY, top, front, back, tones } = panel;
  const angles = panelAngles(panel);
  const down = springY - (panel.bottom ?? 0);
  const box = (a: number) => boxDistance(a, halfWidth, top - springY, down);
  /** One row of points around the arch, at a distance from its centre and a position outwards. */
  const row = (distance: (a: number) => number, out: number): Point[] =>
    angles.map((a) => [Math.cos(a) * distance(a), springY + Math.sin(a) * distance(a), out]);
  const hole = (offset: number) => (a: number) => Math.min(holeDistance(a, panel, offset), box(a));

  const { back: backTone, reveal: revealTone } = tones;
  if (backTone) builder.skin([row(hole(0), back), row(box, back)], () => backTone);
  const mouldRows = panel.mould.map(([offset, out]) => row(hole(offset), out));
  const edge = mouldRows[0] ?? row(hole(0), front);
  if (revealTone) builder.skin([edge, row(hole(0), back)], () => revealTone);

  const last = panel.mould.at(-1)?.[0] ?? 0;
  const foot = row(hole(last), front);
  const strips = [...mouldRows, foot];
  // Rows run outwards from the hole, so they are listed from the outside in to face the viewer.
  builder.skin([...strips].reverse(), (r, i) => tones.mould(strips.length - 2 - r, (angles[i]! + angles[i + 1]!) / 2 / Math.PI));
  const steps = panel.wallSteps ?? 1;
  const wallRows = Array.from({ length: steps + 1 }, (_, k) => {
    const t = 1 - k / steps;
    return row((a) => hole(last)(a) * (1 - t) + box(a) * t, front);
  });
  builder.skin(wallRows, () => tones.wall);
  if (panel.sill === undefined) addFeet(builder, panel, tones.wall);
}

/** Closes the underside of an arcade arch, where it rests on the columns. The thin moulding above needs no closing. */
function addFeet(builder: MeshBuilder, { halfWidth, springY, holeRadius, front, back }: ArchPanel, color: string): void {
  for (const [x0, x1] of [[holeRadius, halfWidth], [-halfWidth, -holeRadius]] as const) {
    builder.quad([x0, springY, back], [x1, springY, back], [x1, springY, front], [x0, springY, front], color);
  }
}
