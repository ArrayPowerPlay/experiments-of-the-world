/**
 * The shared language of the Newton lesson: what the visitor can set up, and what the light does then.
 * Angles are degrees in the vertical plane of the light (x to the right, y up); a positive angle points upwards.
 */

/** Kinds of glass the visitor can choose. */
export type GlassId = 'crown' | 'flint';

/** What the visitor has chosen. Plain values only; the lab clock is not part of it. */
export interface NewtonState {
  glass: GlassId;
  /** Turn of the first prism away from its position of least deviation for green light, degrees. */
  prismTurnDeg: number;
  /** The board with a small hole that lets only one colour through. */
  board: boolean;
  /** Wavelength whose light goes through the hole, nanometres. */
  boardNm: number;
  /** A second, equal prism upside down behind the first: it bends the light back. */
  second: boolean;
  /** Shows what people believed: glass stains the light, and every further glass stains it again. */
  imagined: boolean;
}

/** One point in the plane of the light, scene units. */
export interface LightPoint {
  x: number;
  y: number;
}

/** The path of one colour through the room. */
export interface ColourPath {
  wavelengthNm: number;
  /** Corners of the path from the hole in the shutter on; straight lines between them. The last one is where the light ends. */
  points: readonly LightPoint[];
  /** Index in `points` of the first corner at which this colour travels apart from the others (the way out of the first prism). */
  splitsAt: number;
  /** Where it ends: on the white wall, on the board, or inside a prism (total reflection). */
  endsOn: 'wall' | 'board' | 'prism' | 'elsewhere';
}

/** Everything the light does for one set-up. A pure function of the state, see physics/trace.ts. */
export interface LightTrace {
  /** From red to violet, evenly spaced over the visible wavelengths. */
  paths: readonly ColourPath[];
  /** True deviation of green light by the first prism, degrees; null when it does not get out. */
  deviationDeg: number | null;
  /** True angle between red and violet behind the first prism, degrees; null when one of them does not get out. */
  spreadDeg: number | null;
  /** What the wall shows: nothing, a full band of colours, one colour, or white light again. */
  wall: 'dark' | 'band' | 'single' | 'white';
}
