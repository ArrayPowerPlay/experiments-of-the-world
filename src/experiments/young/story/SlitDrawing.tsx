/** Small inline SVG icons showing the three possible screen patterns for step 1. */
import type { Guess } from '../content/types';
import styles from './YoungStory.module.css';

/** Draws a tiny schematic of the viewing screen for each guess option. */
export function SlitDrawing({ guess }: { guess: Guess }) {
  return (
    <svg className={styles.icon} viewBox="0 0 56 44" width="56" height="44" aria-hidden="true">
      <rect x="2" y="2" width="52" height="40" rx="5" fill="#2c2620" stroke="#7d6447" strokeWidth="1.5" />
      {guess === 'two' && (
        <>
          <rect x="16" y="7" width="6" height="30" rx="2" fill="#9ee898" />
          <rect x="34" y="7" width="6" height="30" rx="2" fill="#9ee898" />
        </>
      )}
      {guess === 'fringes' && (
        <>
          <rect x="6" y="7" width="3" height="30" rx="1" fill="#68b065" opacity="0.45" />
          <rect x="12" y="7" width="3.5" height="30" rx="1" fill="#7dd678" opacity="0.7" />
          <rect x="19" y="7" width="4" height="30" rx="1" fill="#95ea8f" opacity="0.9" />
          <rect x="26" y="7" width="4" height="30" rx="1" fill="#b4f5ad" />
          <rect x="33" y="7" width="4" height="30" rx="1" fill="#95ea8f" opacity="0.9" />
          <rect x="40.5" y="7" width="3.5" height="30" rx="1" fill="#7dd678" opacity="0.7" />
          <rect x="47" y="7" width="3" height="30" rx="1" fill="#68b065" opacity="0.45" />
        </>
      )}
      {guess === 'blur' && (
        <>
          <rect x="7" y="7" width="42" height="30" rx="6" fill="#82cf7d" opacity="0.28" />
          <rect x="13" y="7" width="30" height="30" rx="6" fill="#98e093" opacity="0.42" />
          <rect x="20" y="7" width="16" height="30" rx="5" fill="#b4f5ad" opacity="0.55" />
        </>
      )}
    </svg>
  );
}
