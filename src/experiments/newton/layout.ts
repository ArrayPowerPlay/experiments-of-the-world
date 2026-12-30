/**
 * Space of the Newton diorama: a dark room cut open like a doll's house, standing on the wooden table of the site.
 * The light travels in the plane z = 0 from the shutter at the left to the white wall at the right.
 */

/** Inside of the room. The front (+z) and the ceiling are cut away, so that the visitor looks in. */
export const ROOM = { xMin: -6, xMax: 6, yFloor: 0, yTop: 9, zBack: -3, zFront: 2.4, wall: 0.3 } as const;

/** Top of the table under the room. */
export const TABLE_Y = -0.45;

/** The hole in the shutter, where the sunbeam enters. */
export const HOLE = { x: ROOM.xMin, y: 7.6, radius: 0.13 } as const;

/** Direction of the sunbeam: it comes down from the sun. */
export const SUNBEAM_DEG = -34;

/** Thickness of the drawn sunbeam. */
export const BEAM_WIDTH = 0.26;

/** Apex angle of both prisms, degrees. */
export const APEX_DEG = 60;

/** Centre of the first prism (on the sunbeam) and length of one side of its triangle; `length` is its extent along z. */
export const PRISM = { x: -1.4, y: HOLE.y + Math.tan((SUNBEAM_DEG * Math.PI) / 180) * (-1.4 - HOLE.x), side: 1.3, length: 1.5 } as const;

/** Where the board with the hole stands, and the radius of its hole. */
export const BOARD = { x: 1.6, holeRadius: 0.07, height: 2.2 } as const;

/**
 * x of the second prism, which stands upside down. Alone it stands close to the first, where the colours are still together, and joins
 * them to white; with the board it stands behind the board. It glides up and down with the light that must meet it.
 */
export const SECOND_X = { alone: 0.1, behindBoard: 2.9 } as const;

/** Inner face of the white wall that catches the light. */
export const WALL_X = ROOM.xMax;

/** The angle between the colours is really only two or three degrees. It is drawn this many times wider, and the page says so. */
export const FAN = 4;

/** How far the visitor can turn the first prism. Further to the left the glass would hold the light back. */
export const TURN_RANGE = { min: -7, max: 22, start: 0 } as const;

/** Visible light used by the lesson, nanometres, and the green that counts as its middle. */
export const LIGHT_NM = { red: 660, middle: 540, violet: 410 } as const;
