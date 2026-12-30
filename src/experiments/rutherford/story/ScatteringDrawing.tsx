/**
 * Small inline SVG diagrams for the Rutherford guess choices and "Dig deeper" scattering view.
 */
import type { Guess } from '../content/types';
import styles from './RutherfordStory.module.css';

/** Draws a tiny brass-and-ink icon representing each of the three guess choices. */
export function GuessDrawing({ guess }: { guess: Guess }) {
  return (
    <svg className={styles.icon} viewBox="0 0 56 40" width="56" height="40" aria-hidden="true">
      <rect x="27" y="4" width="3" height="32" rx="1" fill="#c9932c" />
      <g stroke="#2b1b10" strokeWidth="1.8" strokeLinecap="round" fill="none">
        {guess === 'all' && (
          <>
            <path d="M4 11 H50" />
            <path d="M4 20 H50" />
            <path d="M4 29 H50" />
          </>
        )}
        {guess === 'stop' && (
          <>
            <path d="M4 11 H25" />
            <path d="M4 20 H25" />
            <path d="M4 29 H25" />
            <circle cx="25" cy="11" r="2.2" fill="#b44f27" stroke="none" />
            <circle cx="25" cy="20" r="2.2" fill="#b44f27" stroke="none" />
            <circle cx="25" cy="29" r="2.2" fill="#b44f27" stroke="none" />
          </>
        )}
        {guess === 'bounce' && (
          <>
            <path d="M4 10 H50" />
            <path d="M4 30 H50" />
            <path d="M4 20 Q23 20 23 15 Q23 10 8 5" stroke="#b44f27" strokeWidth="2.1" />
            <circle cx="28.5" cy="20" r="3" fill="#b44f27" stroke="none" />
          </>
        )}
      </g>
    </svg>
  );
}

/** Schematic hyperbolic scattering diagram shown inside "Dig deeper". */
export function ScatteringDrawing() {
  return (
    <svg
      className={styles.diagram}
      viewBox="0 0 260 120"
      width="260"
      height="120"
      role="img"
      aria-label="Hyperbolic Coulomb scattering around a tiny positive nucleus"
    >
      <rect x="0" y="0" width="260" height="120" rx="6" fill="#f7ebd0" stroke="#9e7b42" strokeWidth="1.2" />
      <line x1="16" y1="60" x2="244" y2="60" stroke="#8a7454" strokeDasharray="4 4" strokeWidth="1" />
      <line x1="16" y1="36" x2="170" y2="36" stroke="#b44f27" strokeDasharray="3 3" strokeWidth="1" />
      <circle cx="155" cy="60" r="7" fill="#c9932c" stroke="#2b1b10" strokeWidth="1.4" />
      <text x="155" y="80" textAnchor="middle" fontSize="10" fill="#2b1b10" fontWeight="700">
        +Ze
      </text>
      <path d="M16 36 Q128 36 148 22 T232 -6" fill="none" stroke="#b44f27" strokeWidth="2.4" />
      <path d="M16 36 Q128 36 148 22 L198 10" fill="none" stroke="#b44f27" strokeWidth="2.4" />
      <path d="M16 96 H244" fill="none" stroke="#2b1b10" strokeWidth="1.4" strokeOpacity="0.45" />
      <line x1="78" y1="36" x2="78" y2="60" stroke="#2b1b10" strokeWidth="1.1" />
      <text x="72" y="51" textAnchor="end" fontSize="10" fill="#2b1b10" fontWeight="700">
        b
      </text>
      <text x="184" y="31" fontSize="11" fill="#b44f27" fontWeight="700">
        θ
      </text>
      <path d="M174 36 A26 26 0 0 0 171 23" fill="none" stroke="#b44f27" strokeWidth="1.2" />
      <text x="20" y="29" fontSize="9.5" fill="#2b1b10">
        α (+2e)
      </text>
      <text x="20" y="109" fontSize="9.5" fill="#5e4b34">
        far hit → straight
      </text>
    </svg>
  );
}
