/**
 * The look of every scene, in ONE place: colours, shared material settings, light, sky and tone mapping.
 * To change the whole style of the site (warmer, cooler, another time of day), edit this file and nothing else.
 *
 * How to use it:
 *   <meshStandardMaterial {...MATERIALS.stone} map={myTexture} />
 * When a texture already carries the colour, override `color="#ffffff"` and draw the texture with the PALETTE colours.
 *
 * Mood: a hand-made miniature on a wooden table, lit by a low, warm sun. Colours are slightly muted, like paint and
 * real materials, never neon. Pure white and pure black are avoided so that light and shadow keep their detail.
 */
import { ACESFilmicToneMapping, AgXToneMapping, NeutralToneMapping, type ToneMapping } from 'three';

/** Every named colour (sRGB hex). Light/dark variants are for painting texture detail around the main colour. */
export const PALETTE = {
  /** Pale Pisan marble: warm cream, not white. */
  stone: '#e3d7c0',
  stoneLight: '#f0e7d5',
  stoneDark: '#b3a288',
  /** Joints and grime between stones. */
  mortar: '#8d7e68',
  /** Sawn timber: mast, beam, crates. */
  wood: '#b98a56',
  woodLight: '#d3a873',
  woodDark: '#7d5430',
  /** Polished walnut: diorama rim and table. */
  walnut: '#5b412b',
  walnutLight: '#80603f',
  walnutDark: '#2d1d13',
  brass: '#d9b56c',
  brassDark: '#7d5c25',
  iron: '#4b4a4c',
  ironRust: '#7a4b32',
  lead: '#8b9099',
  rope: '#c6a877',
  ropeDark: '#8a6d45',
  /** Late-summer Tuscan grass: olive green with straw tips. */
  grass: '#77834a',
  grassLight: '#a9a368',
  grassDark: '#4c5a35',
  soil: '#695040',
  soilLight: '#9a7c5c',
  soilDark: '#442d1f',
  /** Dry earth of the path, and the dust it throws up. */
  dust: '#d3b88f',
  paper: '#f1e6cd',
  /** Paving slabs around the tower. */
  paving: '#cbb898',
  pavingLight: '#dfd0b4',
  pavingDark: '#9d8a6d',
  /** Tree foliage. */
  leaf: '#6d8040',
  leafDark: '#3e5230',
  cypress: '#3f5534',
  terracotta: '#b9683f',
  /** Soft warm glow for "you can grab this". */
  highlight: '#ffcf7a',
  /** Egypt: desert sand, sun-dried brick, the beds of rock below, and the green thread of the Nile. */
  sand: '#d9b67f',
  sandLight: '#ecd2a2',
  sandDark: '#b08a58',
  mudBrick: '#b98a60',
  mudBrickLight: '#d6ac7e',
  mudBrickDark: '#86603f',
  sandstone: '#c2946c',
  sandstoneRed: '#a76d50',
  granite: '#a98f86',
  graniteDark: '#6f5d59',
  nile: '#4d8283',
  nileDark: '#2b5356',
  papyrus: '#8f9a4e',
  palm: '#718445',
  palmDark: '#3c4c2a',
  /** Undyed linen and the two dyes used for awnings. */
  linen: '#efe3c9',
  dyeRed: '#a94f38',
  dyeBlue: '#4f7886',
} as const;

/** Settings shared by any MeshStandardMaterial or MeshPhysicalMaterial. */
export interface MaterialLook {
  readonly color: string;
  readonly roughness: number;
  readonly metalness: number;
}

/** Shared material settings, by substance. */
export const MATERIALS = {
  stone: { color: PALETTE.stone, roughness: 0.82, metalness: 0 },
  paving: { color: PALETTE.paving, roughness: 0.88, metalness: 0 },
  wood: { color: PALETTE.wood, roughness: 0.68, metalness: 0 },
  woodDark: { color: PALETTE.woodDark, roughness: 0.6, metalness: 0 },
  /** Oiled, polished furniture wood. */
  walnut: { color: PALETTE.walnut, roughness: 0.4, metalness: 0 },
  brass: { color: PALETTE.brass, roughness: 0.3, metalness: 1 },
  iron: { color: PALETTE.iron, roughness: 0.52, metalness: 0.9 },
  lead: { color: PALETTE.lead, roughness: 0.58, metalness: 0.85 },
  rope: { color: PALETTE.rope, roughness: 0.95, metalness: 0 },
  grass: { color: PALETTE.grass, roughness: 0.92, metalness: 0 },
  soil: { color: PALETTE.soil, roughness: 1, metalness: 0 },
  paper: { color: PALETTE.paper, roughness: 0.9, metalness: 0 },
} as const satisfies Record<string, MaterialLook>;

/** Sun, sky fill and image-based light. Intensities are three.js physical units (irradiance). */
export const LIGHT = {
  /** Low warm sun: the key light, the only one that casts shadows. */
  sunColor: '#ffd9a4',
  sunIntensity: 4.6,
  /** Soft fill: cool from the sky above, warm bounce from the wood below. */
  skyColor: '#c3d3e4',
  bounceColor: '#a8835f',
  skyIntensity: 0.42,
  /** Strength of the light and reflections that come from the built-in environment. */
  environmentIntensity: 0.42,
} as const;

/** Colours of the sky dome, from the horizon up, and of the far landscape. */
export const SKY = {
  /** Multiplies everything below; raise it for a brighter sky without changing its colours. */
  brightness: 1.1,
  horizon: '#ffd79a',
  low: '#fbe0c0',
  middle: '#a6cae4',
  top: '#6c9dce',
  /** Glow around the sun. */
  sunGlow: '#fff0cf',
  /** Out-of-focus fields around the table: dry straw, olive green, and deep shade close by. */
  fieldLight: '#c4a468',
  field: '#88814f',
  fieldShade: '#453f2b',
  trees: '#4c5539',
  /** Hills, from the nearest layer to the farthest, more and more lost in haze. */
  hills: ['#7f8a66', '#a3a688', '#c0b99f', '#dcc9a6'],
} as const;

/** What lies around the table: far landscape under the same sky. Same meaning of the names as in `SKY`. */
export interface LandColors {
  readonly fieldLight: string;
  readonly field: string;
  readonly fieldShade: string;
  readonly trees: string;
  readonly hills: readonly [string, string, string, string];
}

/** The desert of Egypt: pale dunes in warm haze and a dark green thread of palms along the Nile. */
export const DESERT_LAND: LandColors = {
  fieldLight: '#dfbd86',
  field: '#c79d66',
  fieldShade: '#6b4a30',
  trees: '#5c6540',
  hills: ['#b98d5c', '#cda673', '#dcbd91', '#e7d0ac'],
};

/** The available film-like curves, so the choice below can be switched by name. */
const TONE_CURVES = { agx: AgXToneMapping, aces: ACESFilmicToneMapping, neutral: NeutralToneMapping } as const;

/** How bright light is squeezed into the screen's range. `Lights` applies it to the renderer. */
export const TONE: { readonly mapping: ToneMapping; readonly exposure: number } = {
  mapping: TONE_CURVES.aces,
  exposure: 1.02,
};
