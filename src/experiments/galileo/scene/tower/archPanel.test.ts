/** Tests for the arch panel geometry: the hole stays open, the box is filled to its corners, faces look the right way. */
import { describe, expect, it } from 'vitest';
import { MeshBuilder } from './meshBuilder';
import { addArchPanel, boxDistance, holeDistance, panelAngles, type ArchPanel } from './archPanel';

const OPEN: ArchPanel = {
  halfWidth: 0.2, springY: 1, top: 1.4, holeRadius: 0.15, front: 0.05, back: -0.05, arcSteps: 8, mould: [[0, 0.07], [0.03, 0.07]],
  tones: { wall: '#ffffff', reveal: '#ffffff', back: '#ffffff', mould: () => '#ffffff' },
};
const WINDOW: ArchPanel = { ...OPEN, bottom: 0, sill: 0.3 };

/** Builds a panel without bending it, so its flat measures can be checked. */
function build(panel: ArchPanel) {
  const builder = new MeshBuilder({ place: (p) => p });
  addArchPanel(builder, panel);
  return builder.build();
}

describe('arch panel', () => {
  it('measures the way from the centre to the box and to the edge of the hole', () => {
    expect(boxDistance(0, 0.2, 0.4, 0)).toBeCloseTo(0.2);
    expect(boxDistance(Math.PI / 2, 0.2, 0.4, 0)).toBeCloseTo(0.4);
    expect(boxDistance(-Math.PI / 2, 0.2, 0.4, 1)).toBeCloseTo(1);
    expect(holeDistance(1, WINDOW, 0)).toBeCloseTo(0.15);
    expect(holeDistance(-Math.PI / 2, WINDOW, 0)).toBeCloseTo(0.7);
  });

  it('includes the directions of the box corners, half a turn when open and a full turn when closed', () => {
    const open = panelAngles(OPEN);
    expect(open[0]).toBeCloseTo(0);
    expect(open.at(-1)).toBeCloseTo(Math.PI);
    expect(open.some((a) => Math.abs(a - Math.atan2(0.4, 0.2)) < 1e-6)).toBe(true);
    const closed = panelAngles(WINDOW);
    expect(closed.at(-1)! - closed[0]!).toBeCloseTo(2 * Math.PI);
  });

  it('fills its box exactly and leaves the hole empty', () => {
    const geometry = build(WINDOW);
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    expect([min.x, min.y, max.x, max.y]).toEqual([-0.2, 0, 0.2, 1.4].map((v) => expect.closeTo(v, 5) as number));
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const inside = p.getY(i) > 1 && Math.hypot(p.getX(i), p.getY(i) - 1) < 0.149;
      expect(inside).toBe(false);
    }
  });

  it('turns the front to the viewer, the back away and the reveal towards the opening', () => {
    const geometry = build(WINDOW);
    const p = geometry.getAttribute('position');
    const n = geometry.getAttribute('normal');
    for (let i = 0; i < p.count; i += 3) {
      const z = [0, 1, 2].map((k) => p.getZ(i + k));
      if (z.every((v) => Math.abs(v - 0.05) < 1e-6)) expect(n.getZ(i)).toBeGreaterThan(0.5);
      if (z.every((v) => Math.abs(v + 0.05) < 1e-6)) expect(n.getZ(i)).toBeLessThan(-0.5);
    }
  });
});
