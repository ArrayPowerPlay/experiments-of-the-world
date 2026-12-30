/**
 * Visual layout, lighting, and colour tokens for the Rutherford 1909 Manchester dark
 * brass-and-walnut laboratory diorama. Built on top of the site's shared `PALETTE`.
 */
import { PALETTE } from '../../../../scene/look';
import { PLATE, SCREEN_RADIUS, TABLE_Y } from '../../layout';

/** Radial gap around the -x axis where the lead alpha source enters the curved ZnS screen (radians). */
export const SCREEN_GAP_HALF_RAD = (28 * Math.PI) / 180;

/** Angle span of the curved zinc-sulfide detector screen (radians). */
export const SCREEN_ARC_RAD = Math.PI * 2 - SCREEN_GAP_HALF_RAD * 2;

/** Outer walnut bezel rim around the dark slate apparatus base plate. */
export const PLATE_RIM = {
  outerRadius: PLATE.radius + 0.22,
  innerRadius: PLATE.radius - 0.14,
  height: PLATE.height + 0.03,
  footHeight: Math.max(0.02, -TABLE_Y - PLATE.height),
} as const;

/** Brass degree ring inlaid flush on the top surface of the slate plate around the detector screen. */
export const DEGREE_RING = {
  innerRadius: SCREEN_RADIUS + 0.28,
  outerRadius: PLATE.radius - 0.24,
  y: PLATE.topY + 0.008,
} as const;

/** Moody warm Edwardian laboratory palette and lighting rig. */
export const LAB_LAYOUT = {
  backdrop: {
    /** Deep warm slate-umber lab backdrop (never pitch black). */
    background: '#1c1816',
    fogColor: '#1f1b18',
    fogNear: 18,
    fogFar: 46,
    /** Warm brass desk-lamp key light from upper-left-front. */
    keyPos: [-9.5, 11.5, 8.0] as const,
    keyColor: '#ffd7a3',
    keyIntensity: 4.8,
    /** Cool slate ambient window bounce paired with warm walnut ground bounce. */
    hemiSkyColor: '#7f93a8',
    hemiGroundColor: '#5a3e28',
    hemiIntensity: 0.72,
    /** Soft front-right fill keeping dark slate and degree markings readable. */
    fillPos: [8.5, 5.2, 7.5] as const,
    fillColor: '#c3d0de',
    fillIntensity: 1.15,
    /** Subtle warm back rim separating lead box, foil frame, and brass stanchions. */
    rimPos: [2.5, 7.0, -9.5] as const,
    rimColor: '#f7c58a',
    rimIntensity: 1.35,
    environmentIntensity: 0.78,
  },
  materials: {
    slate: '#26292e',
    slateLight: '#363b42',
    slateDark: '#1b1d21',
    walnut: PALETTE.walnut,
    walnutDark: PALETTE.walnutDark,
    brass: PALETTE.brass,
    brassDark: PALETTE.brassDark,
    copper: '#b86c43',
    lead: '#5a5f68',
    leadDark: '#393d44',
    gold: '#f0c14b',
    goldEdge: '#b8861f',
    phosphor: '#1f2b22',
    phosphorGlow: '#b8ff7a',
    flashStraight: '#a8ff78',
    flashDeflected: '#ffd166',
    flashBackscatter: '#ff7b47',
    radiumGlow: '#ffae4a',
    plumPositive: '#e89584',
    plumElectron: '#7cd4f5',
    leather: '#4c2c24',
  },
} as const;
