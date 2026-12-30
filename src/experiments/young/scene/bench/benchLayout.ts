/**
 * Named dimensions, elevations, and colours specific to the 1801 Young optical bench diorama.
 * Reuses shared colours and material definitions from `src/scene/look.ts` wherever substances match.
 */
import { BENCH, SCREEN_X, SLIT_X, SOURCE_X, TABLE_Y } from '../../layout';
import { MATERIALS, PALETTE } from '../../../../scene/look';

/** Derived geometry constants for the walnut plinth, recessed slate ripple bed, brass rails, and props. */
export const BENCH_LAYOUT = {
  /** Shared table top below the levelling feet. */
  tableY: TABLE_Y,
  /** Outer plinth footprint, matching `BENCH` from the lesson layout. */
  plinth: {
    xMin: BENCH.xMin,
    xMax: BENCH.xMax,
    zMin: BENCH.zMin,
    zMax: BENCH.zMax,
    width: BENCH.xMax - BENCH.xMin,
    depth: BENCH.zMax - BENCH.zMin,
    centerX: (BENCH.xMin + BENCH.xMax) * 0.5,
    centerZ: (BENCH.zMin + BENCH.zMax) * 0.5,
    /** Underside of the main plinth slab where the brass levelling feet seat. */
    bottomY: -0.24,
    /** Top of the plinth slab (`y = 0`). */
    topY: BENCH.plinthTop,
    height: BENCH.plinthTop - -0.24,
    /** Corner/edge chamfer radius. */
    bevel: 0.045,
    /** Recessed decorative lower skirt below the main slab. */
    skirtHeight: 0.05,
    skirtInset: 0.14,
  },
  /** Four turned brass levelling feet resting flush on `TABLE_Y`. */
  feet: {
    topY: -0.24,
    bottomY: TABLE_Y,
    height: -0.24 - TABLE_Y,
    padRadius: 0.24,
    neckRadius: 0.11,
    positions: [
      [BENCH.xMin + 0.7, BENCH.zMin + 0.65],
      [BENCH.xMax - 0.7, BENCH.zMin + 0.65],
      [BENCH.xMin + 0.7, BENCH.zMax - 0.65],
      [BENCH.xMax - 0.7, BENCH.zMax - 0.65],
    ] as readonly (readonly [number, number])[],
  },
  /** Raised oiled walnut rail deck running beneath the machined brass optical rails. */
  deck: {
    xStart: SOURCE_X - 0.9,
    xEnd: SCREEN_X + 0.55,
    bottomY: BENCH.plinthTop,
    topY: BENCH.bedY - BENCH.railHeight,
    railZ: BENCH.railHalfZ,
    railWidth: 0.34,
  },
  /** Twin machined brass optical rails aligned symmetrically at `±BENCH.railHalfZ`. */
  rails: {
    xStart: SOURCE_X - 0.8,
    xEnd: SCREEN_X + 0.5,
    length: SCREEN_X + 0.5 - (SOURCE_X - 0.8),
    centerX: (SOURCE_X - 0.8 + (SCREEN_X + 0.5)) * 0.5,
    halfZ: BENCH.railHalfZ,
    width: 0.2,
    height: BENCH.railHeight,
    /** Top sits flush with `BENCH.bedY` so the ripple field above `y = 0.44` never clips the rails. */
    topY: BENCH.bedY,
    bottomY: BENCH.bedY - BENCH.railHeight,
    clampPositionsX: [-5.1, -3.5, -1.9, 0.2, 2.3, 4.55] as readonly number[],
  },
  /** Engraved angled brass millimetre scale mounted along the front (`+z`) rail shoulder. */
  ruler: {
    xStart: SLIT_X,
    xEnd: SCREEN_X,
    length: SCREEN_X - SLIT_X,
    centerX: (SLIT_X + SCREEN_X) * 0.5,
    /** Just outside the front rail (+z) so it catches light and stays clear of the wave bed. */
    z: BENCH.railHalfZ + 0.27,
    y: BENCH.bedY - 0.045,
    width: 0.24,
    thickness: 0.028,
    tiltX: 0.42,
  },
  /** Matte dark slate ripple bed recessed cleanly between `SLIT_X` and `SCREEN_X`. */
  slateBed: {
    xStart: SLIT_X - 0.08,
    xEnd: SCREEN_X + 0.02,
    length: SCREEN_X + 0.02 - (SLIT_X - 0.08),
    centerX: (SLIT_X - 0.08 + (SCREEN_X + 0.02)) * 0.5,
    halfZ: BENCH.railHalfZ - 0.11,
    width: (BENCH.railHalfZ - 0.11) * 2,
    /** Exact top surface matching `BENCH.bedY = 0.36`. */
    topY: BENCH.bedY,
    thickness: 0.06,
    /** Low bevelled walnut surround framing the back/front edges of the slate bed. */
    frameRimTopY: BENCH.bedY + 0.035,
    frameOuterHalfZ: BENCH.railHalfZ + 0.16,
  },
  /** Solid walnut pedestal/apron supporting the optical bay from the source to the slit plate. */
  sourceDeck: {
    xStart: SOURCE_X - 0.85,
    xEnd: SLIT_X - 0.08,
    length: SLIT_X - 0.08 - (SOURCE_X - 0.85),
    centerX: (SOURCE_X - 0.85 + (SLIT_X - 0.08)) * 0.5,
    halfZ: BENCH.railHalfZ - 0.11,
    width: (BENCH.railHalfZ - 0.11) * 2,
    topY: BENCH.bedY,
    bottomY: BENCH.plinthTop,
  },
  /** Quiet workshop props placed far behind the optical axis (`z < -2.1`). */
  props: {
    notebook: { x: -3.2, z: -2.46, rotY: 0.19, width: 1.05, depth: 0.72, height: 0.09 },
    apertureRing: { x: 1.65, z: -2.46, outerR: 0.34, innerR: 0.21, height: 0.065 },
    compass: { x: -0.55, z: -2.48, radius: 0.24, height: 0.075 },
  },
  /** Bench-only colours complementing `PALETTE` from `src/scene/look.ts`. */
  colors: {
    slate: '#26292d',
    slateLight: '#343940',
    slateDark: '#1b1d20',
    brassRulerBase: '#cfa85c',
    brassRulerInk: '#2a1f10',
    leather: '#4d2b1e',
    leatherLight: '#6b3c2a',
    leatherDark: '#2f1911',
    baize: '#33483b',
    paperEdge: PALETTE.paper,
    walnut: PALETTE.walnut,
    walnutLight: PALETTE.walnutLight,
    walnutDark: PALETTE.walnutDark,
    brass: PALETTE.brass,
    brassDark: PALETTE.brassDark,
    iron: PALETTE.iron,
  },
  /** Warm dimmed 1801 workshop backdrop so brass, walnut, and parchment stay tactile while waves pop. */
  backdrop: {
    background: '#221c17',
    fogColor: '#282019',
    fogNear: 52,
    fogFar: 110,
    keySunPos: [-9.5, 11.5, 9.0] as readonly [number, number, number],
    keySunColor: '#ffdfb0',
    keySunIntensity: 3.1,
    hemiSkyColor: '#9fb4cb',
    hemiGroundColor: '#5c412b',
    hemiIntensity: 0.55,
    fillPos: [10.0, 5.5, 7.5] as readonly [number, number, number],
    fillColor: '#d9c4a6',
    fillIntensity: 0.62,
    rimPos: [-4.5, 6.0, -9.5] as readonly [number, number, number],
    rimColor: '#ffe0b2',
    rimIntensity: 0.52,
    environmentIntensity: 0.5,
  },
  /** Shared base material presets pulled from `MATERIALS`. */
  materials: {
    walnut: MATERIALS.walnut,
    brass: MATERIALS.brass,
    iron: MATERIALS.iron,
    paper: MATERIALS.paper,
  },
} as const;
