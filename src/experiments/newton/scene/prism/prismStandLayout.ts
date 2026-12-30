/**
 * Pure layout constants and height calculations for the Newton prism stands and aperture board.
 * Keeps every piece anchored cleanly to ROOM.yFloor while adjusting to poses from physics.
 */
import { PRISM, ROOM, SECOND_X } from '../../layout';

/** Position and rotation of a triangular prism in the light plane (z = 0). */
export interface PrismPose {
  x: number;
  y: number;
  angleDeg: number;
}

/** 3D world-space coordinate used for interactive handles such as the prism turning knob. */
export interface Point3D {
  x: number;
  y: number;
  z: number;
}

/** Vertical dimensions of the adjustable hand-turned wooden stand for a given prism height. */
export interface StandRodMetrics {
  /** Top surface of the turned circular wooden base. */
  baseTopY: number;
  /** Top of the outer turned wooden column where the brass locking collar sits. */
  collarY: number;
  /** Height of the horizontal brass crossbar that clears the spinning prism. */
  crossbarY: number;
  /** Bottom of the inner telescoping brass rod (always seated inside the column). */
  rodBottomY: number;
  /** Top of the inner telescoping brass rod (meets the crossbar). */
  rodTopY: number;
  /** Length of the outer turned wooden column above the base. */
  columnHeight: number;
  /** z-offset of each upright fork arm gripping the prism ends. */
  armZ: number;
}

/** Vertical dimensions of the hole board and its floor-mounted rails. */
export interface BoardElevation {
  /** Centre y of the board (matches the aperture hole height). */
  boardCenterY: number;
  /** Bottom edge of the wooden board. */
  boardBottomY: number;
  /** Height of the twin brass mounting rails from floor to board bottom. */
  railHeight: number;
}

/** Stand base dimensions. */
export const STAND = {
  baseRadius: 0.56,
  baseHeight: 0.22,
  columnBaseRadius: 0.14,
  columnMaxHeight: 1.05,
  rodRadius: 0.055,
  crossbarHalfLength: PRISM.length / 2 + 0.11,
  crossbarRadius: 0.042,
  armRadius: 0.036,
  armClearanceZ: 0.095,
  /** Extra space below the prism circumradius so the crossbar never touches it while rotating. */
  crossbarGap: 0.22,
  capThickness: 0.052,
  pivotPinRadius: 0.068,
  /** Radial offset of the finger-sized brass turning knob on the apex corner claw (local +y). */
  knobRadius: PRISM.side / Math.sqrt(3) + 0.085,
  /** World z-coordinate of the brass turning knob head mounted forward on the apex corner claw. */
  knobZ: PRISM.length / 2 + 0.055,
  /** Back fork arm offset behind the glass prism (z < 0). */
  rearCrossbarLength: PRISM.length / 2 + 0.11,
  /** Maximum depth below the floor used when fading out without poking under the table. */
  sinkDepth: 0.36,
} as const;

/** Hole board visual dimensions. */
export const BOARD_STYLE = {
  width: 1.28,
  thickness: 0.085,
  railOffsetZ: 0.42,
  railRadius: 0.036,
  baseRadiusX: 0.28,
  baseLengthZ: 1.32,
  baseHeight: 0.16,
  frameWidth: 0.055,
} as const;

/** Default fixed pose for the first prism when physics is not yet connected. */
export const DEFAULT_FIRST_POSE: PrismPose = {
  x: PRISM.x,
  y: PRISM.y,
  angleDeg: 0,
};

/** Default fixed pose for the second (upside-down) prism when physics is not yet connected. */
export const DEFAULT_SECOND_POSE: PrismPose = {
  x: SECOND_X.alone,
  y: 3.55,
  angleDeg: 180,
};

/** Default height of the hole in the board when physics is not yet connected. */
export const DEFAULT_HOLE_Y = 3.55;

/** Default internal light chord endpoints in local prism coordinates (minimum deviation ≈ horizontal). */
export const DEFAULT_INNER_CHORD = {
  entryX: -0.34,
  entryY: 0.06,
  exitX: 0.34,
  exitY: 0.06,
} as const;

/** Smooth cubic ease-in-out curve for presence (0..1) so rising and sinking feel gentle and weighted. */
export function presenceEase(presence: number): number {
  const t = Math.max(0, Math.min(1, presence));
  return t * t * (3 - 2 * t);
}

/**
 * Computes stand column, locking collar, telescoping brass rod, and crossbar heights for a given prism pose.
 * Never lets the crossbar touch the rotating prism and never leaves the brass rod detached from its column.
 */
export function standRodMetrics(prismY: number, prismSide: number): StandRodMetrics {
  const circumradius = prismSide / Math.sqrt(3);
  const crossbarY = Math.max(ROOM.yFloor + STAND.baseHeight + 0.25, prismY - circumradius - STAND.crossbarGap);
  const baseTopY = ROOM.yFloor + STAND.baseHeight;
  const available = Math.max(0.18, crossbarY - baseTopY - 0.14);
  const columnHeight = Math.min(STAND.columnMaxHeight, available * 0.62);
  const collarY = baseTopY + columnHeight;
  const rodBottomY = Math.max(ROOM.yFloor + 0.08, collarY - Math.min(0.45, columnHeight * 0.65));

  return {
    baseTopY,
    collarY,
    crossbarY,
    rodBottomY,
    rodTopY: crossbarY,
    columnHeight,
    armZ: PRISM.length / 2 + STAND.armClearanceZ,
  };
}

/** Computes the board's vertical placement so its cut-out hole stays centred at `holeY`. */
export function boardElevation(holeY: number, boardHeight: number): BoardElevation {
  const boardCenterY = Math.max(ROOM.yFloor + boardHeight / 2 + 0.12, holeY);
  const boardBottomY = boardCenterY - boardHeight / 2;
  return {
    boardCenterY,
    boardBottomY,
    railHeight: Math.max(0.1, boardBottomY - ROOM.yFloor - BOARD_STYLE.baseHeight * 0.4),
  };
}

/**
 * World-space position of the finger-sized brass turning knob mounted on the apex corner claw
 * of a prism. Exported for pointer/hand interactions so the grab point follows the prism accurately
 * and never crosses the light entering or leaving the flat faces.
 */
export function knobPosition(pose: PrismPose): Point3D {
  const rad = (pose.angleDeg * Math.PI) / 180;
  const ly = STAND.knobRadius;
  return {
    x: pose.x - ly * Math.sin(rad),
    y: pose.y + ly * Math.cos(rad),
    z: STAND.knobZ,
  };
}
