/** Small drawings of the Earth for the three answers: the part to be measured lies on its rim in copper. Decoration only. */
import type { Guess } from '../content/types';
import styles from './EraStory.module.css';

const CENTRE = 24;
const GLOBE_RADIUS = 15.5;
/** The measured way runs a little outside the globe, like a cord laid around it. */
const WAY_RADIUS = 19.5;

/** From where to where the way goes, degrees clockwise from the top. The short piece is drawn longer than a real one, to be seen. */
const WAY: Record<Exclude<Guess, 'whole'>, readonly [number, number]> = { half: [-90, 90], piece: [8, 58] };

/** A point at `radius` in the direction `deg`, as "x y". */
function at(radius: number, deg: number): string {
  const angle = (deg * Math.PI) / 180;
  return `${(CENTRE + radius * Math.sin(angle)).toFixed(2)} ${(CENTRE - radius * Math.cos(angle)).toFixed(2)}`;
}

/** The way as a cord; where it does not close, a peg stands at each end. */
function Way({ guess }: { guess: Guess }) {
  if (guess === 'whole') return <circle cx={CENTRE} cy={CENTRE} r={WAY_RADIUS} />;
  const [from, to] = WAY[guess];
  return (
    <>
      <path d={`M${at(WAY_RADIUS, from)}A${WAY_RADIUS} ${WAY_RADIUS} 0 0 1 ${at(WAY_RADIUS, to)}`} />
      <path className={styles.pegs} d={[from, to].map((deg) => `M${at(GLOBE_RADIUS, deg)}L${at(WAY_RADIUS + 3, deg)}`).join('')} />
    </>
  );
}

/** Shows the globe from the side, lit from the upper left like the scene. */
export function GlobeDrawing({ guess }: { guess: Guess }) {
  return (
    <svg className={styles.globe} viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
      <circle cx={CENTRE} cy={CENTRE} r={GLOBE_RADIUS} fill="#cfae74" />
      <g fill="none" stroke="#2b1b10" strokeOpacity="0.5" strokeWidth="1">
        <ellipse cx={CENTRE} cy={CENTRE} rx="6.5" ry={GLOBE_RADIUS} />
        <path d="M8.5 24H39.5M11 15.5H37M11 32.5H37" />
      </g>
      <path d="M34.96 13.04A15.5 15.5 0 1 1 13.04 34.96A19.4 19.4 0 0 0 34.96 13.04Z" fill="#2b1b10" opacity="0.28" />
      <circle cx={CENTRE} cy={CENTRE} r={GLOBE_RADIUS} fill="none" stroke="#2b1b10" strokeWidth="1.4" />
      <g className={styles.way}><Way guess={guess} /></g>
    </svg>
  );
}
