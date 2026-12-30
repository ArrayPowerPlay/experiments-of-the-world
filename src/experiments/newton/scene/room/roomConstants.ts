/**
 * Shared measurements, colours and clearance limits for the 1666 Newton dark-room diorama.
 * Only colours unique to this room live here; shared substances come from `src/scene/look.ts`.
 */
import { PALETTE } from '../../../../scene/look';
import { HOLE, ROOM } from '../../layout';

/** Interior room palette: warm aged 17th-century oak, lime plaster, chalk screen, limestone and leather. */
export const ROOM_COLORS = {
  /** Worn oak floorboards: warm honey-umber brown that reads clearly in soft reflected light. */
  floorBase: '#946a44',
  floorLight: '#b5885c',
  floorDark: '#634329',
  /** Aged lime plaster on the back and interior left walls: warm brown, slightly lifted yet quiet so the colour fan pops. */
  plasterBase: '#8d755b',
  plasterLight: '#a38a6f',
  plasterDark: '#64513e',
  /** Calm warm off-white plaster on the right wall inner face (WALL_X), low contrast so the colour band reads cleanly. */
  screenBase: '#dad0bf',
  screenLight: '#e0d6c6',
  screenDark: '#d0c5b2',
  /** Heavy oak structural timbers, studs and joists: warm chestnut-brown rather than near-black. */
  timberBase: '#7d5634',
  timberLight: '#a17348',
  timberDark: '#543721',
  /** Warm honey-walnut oak wainscot behind the desk so furniture shapes stay clear. */
  wainscotBase: '#8c6644',
  /** Exterior Woolsthorpe-style golden limestone surrounding the shuttered window. */
  exteriorStoneBase: '#d8be92',
  exteriorStoneLight: '#ecd8b2',
  exteriorStoneDark: '#a3875e',
  /** Weathered olive-umber painted/stained oak shutter. */
  shutterBase: '#5c6146',
  shutterLight: '#767a5c',
  shutterDark: '#3c402f',
  /** Quiet antique book bindings for the shelf and desk (warm, muted, readable in dim light). */
  bookColors: ['#8c463a', '#4a6449', '#8f693b', '#4e596d', '#754d38', '#9c835b', '#66484b'] as const,
  /** Undyed linen curtain tucked against the back edge of the window jamb. */
  curtain: '#c7b89c',
  /** Warm sunlit rim highlight right outside the shutter hole and around the closed shutter. */
  outsideGlow: '#ffdfb0',
  shutterGlow: '#ffd38a',
  /** Subtle beeswax candle stub on the desk. */
  beeswax: '#dfc996',
  /** Quill feather tone. */
  quill: '#e8dec8',
  /** Dark ink inside the glass inkwell. */
  ink: '#1f1a16',
  /** Warm afternoon exterior sun, balanced by soft warm interior fill. */
  sunColor: '#ffda9c',
  fillColor: '#eed8b6',
  hemiSky: '#c7bba3',
  hemiGround: '#87603b',
  /** Warm cutaway wood-and-plaster tones replacing stark black wall slabs. */
  cutTimber: PALETTE.wood,
  cutPlaster: '#c9b69c',
  cutTrim: '#6f4c2f',
  /** Dark walnut rim colour matching the diorama table bases. */
  cutCap: PALETTE.walnut,
  /** Darkens the walnut of the base, so that its sunlit mouldings do not look like scratches on the table. */
  plinthTint: '#ab8b75',
} as const;

/** Outer wall geometry and cutaway bounds. */
export const ROOM_SHELL = {
  /** Left wall is cut cleanly at z = 0.7 so it never hides the first prism. */
  leftCutZ: 0.7,
  /** Plinth extends slightly past the outer walls for a crafted miniature base. */
  plinthPad: 0.32,
  /** Height of the lower dark-oak wainscot panelling on the back wall. */
  wainscotH: 1.85,
  /** Depth of the interior structural studs and top beam. */
  beamDepth: 0.14,
  /** Stub ceiling joists projecting forward from the back wall (always behind z = -0.8). */
  joistEndZ: -2.05,
  /** Pierced window opening inside the left wall (derived from HOLE.y so it always frames the aperture cleanly). */
  winZMin: -1.18,
  winZMax: 0.50,
  winYMin: HOLE.y - 1.65,
  winYMax: Math.min(ROOM.yTop - 0.55, HOLE.y + 0.85),
} as const;

/** Scholar desk placement (strictly behind z = -0.8 and centered inside its timber bay). */
export const DESK = {
  x: -3.08,
  z: -2.22,
  width: 2.5,
  depth: 0.96,
  height: 1.55,
  topThick: 0.1,
} as const;

/** Window curtain placement (tucked behind z = -0.88 on the back jamb so the light plane is clear). */
export const CURTAIN = {
  x: -5.88,
  z: -1.14,
  topY: ROOM_SHELL.winYMax + 0.08,
  height: 2.9,
  width: 0.54,
} as const;
