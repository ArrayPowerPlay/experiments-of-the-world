/**
 * The colours that carry the meaning of the lesson: ONE gold for the angle (wedge, and the slices of the Earth disc) and one sepia
 * for everything the flat world only claims. They are drawn unlit and without tone mapping, so they stay the same colour in every light.
 */

/** The angle: a deep amber, because pale gold disappears in front of sand and sky. */
export const ANGLE_GOLD = { fill: '#f7a91b', glow: '#ffd565', edge: '#7a3d04' } as const;

/** What the flat world expects: brown ink. */
export const GUESS_SEPIA = { fill: '#9a6a43', edge: '#4e2a12' } as const;

/** Light on its way: nearly white in the middle, warm at the sides. */
export const RAY_GOLD = { core: '#ffefb8', side: '#f29a18' } as const;
