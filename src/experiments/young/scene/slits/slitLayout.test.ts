/**
 * Unit tests for pure slit-plate layout, shutter travel, micrometer knob geometry,
 * moving baffle leaf bounds, and smooth spectral lamp colour mapping.
 */
import { describe, expect, it } from 'vitest';
import {
  BENCH,
  OPTIC_Y,
  SEPARATION_RANGE_UM,
  SLIT_DRAWN_SPAN,
  SLIT_X,
  WAVELENGTH_RANGE_NM,
} from '../../layout';
import { BENCH_LAYOUT } from '../bench/benchLayout';
import {
  SLIT_HAND_LAYOUT,
  knobAngleFromSeparation,
  knobWorldPos,
  lightHexFromNm,
  plateLeafBounds,
  shutterWorldPos,
  slitZPositions,
} from './slitLayout';

describe('slitZPositions', () => {
  it('maps minimum separation to symmetric minHalfZ', () => {
    const pos = slitZPositions(SEPARATION_RANGE_UM.min);
    expect(pos.leftZ).toBeCloseTo(-SLIT_DRAWN_SPAN.minHalfZ, 6);
    expect(pos.rightZ).toBeCloseTo(SLIT_DRAWN_SPAN.minHalfZ, 6);
  });

  it('maps maximum separation to symmetric maxHalfZ', () => {
    const pos = slitZPositions(SEPARATION_RANGE_UM.max);
    expect(pos.leftZ).toBeCloseTo(-SLIT_DRAWN_SPAN.maxHalfZ, 6);
    expect(pos.rightZ).toBeCloseTo(SLIT_DRAWN_SPAN.maxHalfZ, 6);
  });

  it('clamps out-of-range separations safely', () => {
    const low = slitZPositions(-50);
    const high = slitZPositions(9999);
    expect(low.rightZ).toBeCloseTo(SLIT_DRAWN_SPAN.minHalfZ, 6);
    expect(high.rightZ).toBeCloseTo(SLIT_DRAWN_SPAN.maxHalfZ, 6);
  });

  it('increases slit spacing monotonically with real separation', () => {
    const a = slitZPositions(150).rightZ;
    const b = slitZPositions(300).rightZ;
    const c = slitZPositions(450).rightZ;
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
  });
});

describe('knobWorldPos', () => {
  it('sits on the front (+z) side of the slit carriage at SLIT_X', () => {
    const [x, y, z] = knobWorldPos();
    expect(x).toBeCloseTo(SLIT_X, 5);
    expect(y).toBeGreaterThan(BENCH.bedY);
    expect(z).toBeGreaterThan(BENCH.railHalfZ);
  });

  it('clears the tilted front brass ruler vertically and along +z', () => {
    const [, y, z] = knobWorldPos();
    const rulerHalfY =
      BENCH_LAYOUT.ruler.width * 0.5 * Math.sin(BENCH_LAYOUT.ruler.tiltX) +
      BENCH_LAYOUT.ruler.thickness * 0.5 * Math.cos(BENCH_LAYOUT.ruler.tiltX);
    const rulerHalfZ =
      BENCH_LAYOUT.ruler.width * 0.5 * Math.cos(BENCH_LAYOUT.ruler.tiltX) +
      BENCH_LAYOUT.ruler.thickness * 0.5 * Math.sin(BENCH_LAYOUT.ruler.tiltX);
    const knobBottomY = y - SLIT_HAND_LAYOUT.knobRadius - 0.014;
    const knobBackZ = z - SLIT_HAND_LAYOUT.knobLength * 0.5;
    expect(knobBottomY).toBeGreaterThan(BENCH_LAYOUT.ruler.y + rulerHalfY);
    expect(knobBackZ).toBeGreaterThan(BENCH_LAYOUT.ruler.z + rulerHalfZ);
  });
});

describe('rail contact and shutter coverage', () => {
  it('aligns railTopY flush with BENCH.bedY', () => {
    expect(SLIT_HAND_LAYOUT.railTopY).toBe(BENCH.bedY);
  });

  it('covers the entire slit window when closed and clears it when open', () => {
    const halfBlade = SLIT_HAND_LAYOUT.shutterHeight * 0.5;
    const closedCenterY = OPTIC_Y;
    expect(closedCenterY - halfBlade).toBeLessThanOrEqual(SLIT_HAND_LAYOUT.slitWindowBottomY);
    expect(closedCenterY + halfBlade).toBeGreaterThanOrEqual(SLIT_HAND_LAYOUT.slitWindowTopY);

    const openCenterY = OPTIC_Y + SLIT_HAND_LAYOUT.shutterOpenLiftY;
    expect(openCenterY - halfBlade).toBeGreaterThanOrEqual(SLIT_HAND_LAYOUT.slitWindowTopY);
  });
});

describe('shutterWorldPos', () => {
  it('places closed shutters centred over the left and right slits', () => {
    const defaultSlits = slitZPositions(SEPARATION_RANGE_UM.start);
    const leftClosed = shutterWorldPos('left', 0);
    const rightClosed = shutterWorldPos('right', 0);
    expect(leftClosed[0]).toBeGreaterThan(SLIT_X);
    expect(leftClosed[2]).toBeCloseTo(defaultSlits.leftZ, 5);
    expect(rightClosed[2]).toBeCloseTo(defaultSlits.rightZ, 5);
  });

  it('slides shutter handle cleanly upward when opening', () => {
    const closed = shutterWorldPos('left', 0);
    const half = shutterWorldPos('left', 0.5);
    const open = shutterWorldPos('left', 1);
    expect(open[1]).toBeGreaterThan(half[1]);
    expect(half[1]).toBeGreaterThan(closed[1]);
    expect(open[1]).toBeGreaterThan(OPTIC_Y);
  });

  it('tracks custom slitSeparationUm when provided', () => {
    const wide = slitZPositions(450);
    const pos = shutterWorldPos('right', 0.5, 450);
    expect(pos[2]).toBeCloseTo(wide.rightZ, 5);
  });
});

describe('plateLeafBounds', () => {
  it('frames two exact non-overlapping slits across the whole separation range', () => {
    const halfSlit = SLIT_HAND_LAYOUT.slitWidth * 0.5;
    for (const sep of [100, 200, 350, 500]) {
      const { leftZ, rightZ } = slitZPositions(sep);
      const { outerLeft, center, outerRight } = plateLeafBounds(sep);

      expect(outerLeft.minZ).toBeCloseTo(SLIT_HAND_LAYOUT.plateMinZ, 6);
      expect(outerLeft.maxZ).toBeCloseTo(leftZ - halfSlit, 6);

      expect(center.minZ).toBeCloseTo(leftZ + halfSlit, 6);
      expect(center.maxZ).toBeCloseTo(rightZ - halfSlit, 6);
      expect(center.maxZ).toBeGreaterThan(center.minZ);

      expect(outerRight.minZ).toBeCloseTo(rightZ + halfSlit, 6);
      expect(outerRight.maxZ).toBeCloseTo(SLIT_HAND_LAYOUT.plateMaxZ, 6);
    }
  });
});

describe('knobAngleFromSeparation', () => {
  it('rotates monotonically across the separation range', () => {
    const a = knobAngleFromSeparation(SEPARATION_RANGE_UM.min);
    const b = knobAngleFromSeparation(300);
    const c = knobAngleFromSeparation(SEPARATION_RANGE_UM.max);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
  });
});

describe('lightHexFromNm', () => {
  it('returns valid #rrggbb hex strings across visible wavelengths', () => {
    for (let nm = WAVELENGTH_RANGE_NM.min; nm <= WAVELENGTH_RANGE_NM.max; nm += 25) {
      expect(lightHexFromNm(nm)).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('produces blue-dominant violet, green-dominant 550nm, and red-dominant 700nm', () => {
    const hexToRgb = (hex: string): [number, number, number] => [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ];

    const violet = hexToRgb(lightHexFromNm(420));
    expect(violet[2]).toBeGreaterThan(violet[1]);

    const green = hexToRgb(lightHexFromNm(550));
    expect(green[1]).toBeGreaterThan(green[2]);

    const red = hexToRgb(lightHexFromNm(680));
    expect(red[0]).toBeGreaterThan(red[1]);
    expect(red[0]).toBeGreaterThan(red[2]);
  });

  it('clamps wavelengths outside the visible range', () => {
    expect(lightHexFromNm(100)).toBe(lightHexFromNm(WAVELENGTH_RANGE_NM.min));
    expect(lightHexFromNm(1200)).toBe(lightHexFromNm(WAVELENGTH_RANGE_NM.max));
  });
});
