/** Simple SVG icons depicting the three possible guesses for crossing yellow and green peas. */
import type { Guess } from '../content/types';
import styles from './MendelStory.module.css';

/** Renders a small icon showing blended yellow-green peas, only yellow peas, or hidden green returning. */
export function PeaGuessDrawing({ guess }: { guess: Guess }) {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 56 40"
      width="56"
      height="40"
      aria-hidden="true"
    >
      <rect x="2" y="4" width="52" height="32" rx="16" fill="#4f6d34" stroke="#2c3e1b" strokeWidth="1.5" />
      {guess === 'blend' && (
        <>
          <circle cx="15" cy="20" r="6.5" fill="#b4be4c" stroke="#5d6423" strokeWidth="1.2" />
          <circle cx="28" cy="20" r="6.5" fill="#b4be4c" stroke="#5d6423" strokeWidth="1.2" />
          <circle cx="41" cy="20" r="6.5" fill="#b4be4c" stroke="#5d6423" strokeWidth="1.2" />
        </>
      )}
      {guess === 'gone' && (
        <>
          <circle cx="15" cy="20" r="6.5" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.2" />
          <circle cx="28" cy="20" r="6.5" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.2" />
          <circle cx="41" cy="20" r="6.5" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.2" />
        </>
      )}
      {guess === 'hide' && (
        <>
          <circle cx="13" cy="20" r="5.5" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.2" />
          <circle cx="24" cy="20" r="5.5" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.2" />
          <circle cx="35" cy="20" r="5.5" fill="#e5be3b" stroke="#7d6114" strokeWidth="1.2" />
          <circle cx="45" cy="20" r="5.5" fill="#63ab4a" stroke="#2b551c" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}
