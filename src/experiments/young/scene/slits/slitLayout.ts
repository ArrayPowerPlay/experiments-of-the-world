/**
 * Pure geometry, placement, and spectral colour helpers for the Young double-slit
 * lantern and adjustable slit-plate assembly. Contains no Three.js imports so it can
 * be unit-tested directly and reused by both the 3D parts and pointer picking.
 */
import {
  BENCH,
  OPTIC_Y,
  SEPARATION_RANGE_UM,
  SLIT_DRAWN_SPAN,
  SLIT_X,
  SOURCE_X,
  WAVELENGTH_RANGE_NM,
} from '../../layout';

/** Which interactive control on the slit carriage the pointer is currently hovering. */
export type SlitHoverTarget = 'left' | 'right' | 'knob' | null;

/** Z-axis span of one moving baffle leaf on the slit plate. */
export interface LeafSpan {
  /** Lower z edge of the leaf (towards the back / left slit). */
  minZ: number;
  /** Upper z edge of the leaf (towards the front / right slit). */
  maxZ: number;
}

/** Shared physical dimensions (scene units) of the lantern, slit plate, shutters, and micrometer knob. */
export const SLIT_HAND_LAYOUT = {
  /** Top surface of the two optical bench rails (flush with BENCH.bedY so ripples clear the rails). */
  railTopY: BENCH.bedY,
  /** Centre x of the lantern collimating aperture. */
  sourceX: SOURCE_X,
  /** Centre x of the double-slit plate. */
  slitX: SLIT_X,
  /** Height of the optical axis (lamp aperture & slit vertical centres). */
  opticY: OPTIC_Y,
  /** Carriage saddle width along x. */
  saddleWidthX: 0.56,
  /** Outer bottom edge of the upright slit baffle frame. */
  plateBottomY: 0.42,
  /** Outer top edge of the upright slit baffle frame. */
  plateTopY: 2.95,
  /** Outer z extent of the upright slit baffle frame (negative = left slit side). */
  plateMinZ: -1.85,
  /** Outer z extent of the upright slit baffle frame (positive = right slit side). */
  plateMaxZ: 1.85,
  /** Thickness of the blackened-brass baffle leaves along x. */
  plateThicknessX: 0.08,
  /** Bottom of the open vertical slit window. */
  slitWindowBottomY: 1.1,
  /** Top of the open vertical slit window. */
  slitWindowTopY: 2.4,
  /** Drawn width of each individual slit along z (enlarged for visibility). */
  slitWidth: 0.14,
  /** Vertical height of each sliding brass shutter blade (covers the full slit window when closed). */
  shutterHeight: 1.34,
  /** Vertical offset above the slit window centre when fully open (clears the window cleanly). */
  shutterOpenLiftY: 1.32,
  /** X offset of the brass shutter blades on the screen-facing side of the plate. */
  shutterOffsetX: 0.075,
  /** X offset of the knurled finger tabs protruding outward for easy grabbing. */
  shutterTabOffsetX: 0.16,
  /** Brass micrometer knob radius. */
  knobRadius: 0.17,
  /** Brass micrometer knob length along +z. */
  knobLength: 0.24,
  /** Z position of the micrometer knob centre (outside the front optical rail). */
  knobZ: BENCH.railHalfZ + 0.52,
  /** Y position of the micrometer knob centre (level with the carriage drive shaft). */
  knobY: BENCH.bedY + 0.26,
  /** Total turns of the micrometer knob across the full separation range. */
  knobTotalTurns: 2.5,
  /** Lantern barrel centre offset behind SOURCE_X so the aperture face sits at SOURCE_X. */
  lanternCenterOffsetX: -0.44,
  /** Lantern collimating aperture radius. */
  apertureRadius: 0.34,
} as const;

/** Clamps a number to [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Maps real slit separation (µm) to the symmetric drawn z centres of the left and right slits.
 * Left slit sits at negative z (farther from viewer); right slit sits at positive z (closer).
 */
export function slitZPositions(slitSeparationUm: number): { leftZ: number; rightZ: number } {
  const span = SEPARATION_RANGE_UM.max - SEPARATION_RANGE_UM.min;
  const t = clamp((slitSeparationUm - SEPARATION_RANGE_UM.min) / span, 0, 1);
  const halfZ = SLIT_DRAWN_SPAN.minHalfZ + t * (SLIT_DRAWN_SPAN.maxHalfZ - SLIT_DRAWN_SPAN.minHalfZ);
  return { leftZ: -halfZ, rightZ: halfZ };
}

/**
 * Computes the z spans of the three moving blackened-brass baffle leaves that form
 * the two real vertical slit openings centred at `leftZ` and `rightZ`.
 */
export function plateLeafBounds(slitSeparationUm: number): {
  outerLeft: LeafSpan;
  center: LeafSpan;
  outerRight: LeafSpan;
} {
  const { leftZ, rightZ } = slitZPositions(slitSeparationUm);
  const halfSlit = SLIT_HAND_LAYOUT.slitWidth * 0.5;
  return {
    outerLeft: {
      minZ: SLIT_HAND_LAYOUT.plateMinZ,
      maxZ: leftZ - halfSlit,
    },
    center: {
      minZ: leftZ + halfSlit,
      maxZ: rightZ - halfSlit,
    },
    outerRight: {
      minZ: rightZ + halfSlit,
      maxZ: SLIT_HAND_LAYOUT.plateMaxZ,
    },
  };
}

/**
 * Returns the world position `[x, y, z]` of the brass micrometer knob on the front (+z)
 * edge of the slit carriage.
 */
export function knobWorldPos(): [number, number, number] {
  return [SLIT_HAND_LAYOUT.slitX, SLIT_HAND_LAYOUT.knobY, SLIT_HAND_LAYOUT.knobZ];
}

/**
 * Returns the rotation angle (radians) of the brass micrometer knob corresponding
 * to the given real slit separation (µm).
 */
export function knobAngleFromSeparation(slitSeparationUm: number): number {
  const span = SEPARATION_RANGE_UM.max - SEPARATION_RANGE_UM.min;
  const t = clamp((slitSeparationUm - SEPARATION_RANGE_UM.min) / span, 0, 1);
  return t * Math.PI * 2 * SLIT_HAND_LAYOUT.knobTotalTurns;
}

/**
 * Returns the world position `[x, y, z]` of a brass shutter's finger tab for pointer
 * hit-testing and visual alignment. Openness `0` is fully closed over the slit; `1` is lifted open.
 */
export function shutterWorldPos(
  side: 'left' | 'right',
  openness: number,
  slitSeparationUm: number = SEPARATION_RANGE_UM.start,
): [number, number, number] {
  const t = clamp(openness, 0, 1);
  const { leftZ, rightZ } = slitZPositions(slitSeparationUm);
  const z = side === 'left' ? leftZ : rightZ;
  const closedY = SLIT_HAND_LAYOUT.opticY;
  const y = closedY + t * SLIT_HAND_LAYOUT.shutterOpenLiftY;
  return [SLIT_HAND_LAYOUT.slitX + SLIT_HAND_LAYOUT.shutterTabOffsetX, y, z];
}

/**
 * Converts a visible wavelength (400..700 nm) into a smooth perceptual RGB hex string
 * for the lantern diffuser glow and subtle lamp light. Clamps out-of-range inputs.
 */
export function lightHexFromNm(wavelengthNm: number): string {
  const nm = clamp(wavelengthNm, WAVELENGTH_RANGE_NM.min, WAVELENGTH_RANGE_NM.max);
  let r: number;
  let g: number;
  let b: number;

  if (nm < 440) {
    r = -(nm - 440) / (440 - 400);
    g = 0;
    b = 1;
  } else if (nm < 490) {
    r = 0;
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm < 510) {
    r = 0;
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
    b = 0;
  } else {
    r = 1;
    g = 0;
    b = 0;
  }

  // Soft edge falloff at the extreme violet/red ends of human vision
  let factor = 1;
  if (nm < 420) {
    factor = 0.6 + 0.4 * ((nm - 400) / 20);
  } else if (nm > 665) {
    factor = 0.65 + 0.35 * ((700 - nm) / 35);
  }

  // Gentle lift so the colour reads richly as warm backlit glass, never neon black
  const lift = (channel: number) => {
    const adjusted = Math.pow(Math.max(0, channel * factor), 0.85);
    return Math.round(clamp(adjusted * 0.9 + 0.1, 0, 1) * 255);
  };

  const toHex = (v: number) => v.toString(16).padStart(2, '0');
  return `#${toHex(lift(r))}${toHex(lift(g))}${toHex(lift(b))}`;
}
