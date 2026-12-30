/** Small decorative prism diagrams for the three guess buttons. */
import type { Guess } from '../content/types';
import styles from './NewtonStory.module.css';

/** Draws a tiny prism receiving a red ray and showing what the chosen guess suggests comes out. */
export function PrismDrawing({ guess }: { guess: Guess }) {
  return (
    <svg className={styles.icon} viewBox="0 0 56 40" width="56" height="40" aria-hidden="true">
      <line x1="2" y1="22" x2="21" y2="20" stroke="#c8372d" strokeWidth="2.6" strokeLinecap="round" />
      <polygon points="28,5 41,33 15,33" fill="rgba(220,235,245,0.55)" stroke="currentColor" strokeWidth="1.6" />
      {guess === 'all' && (
        <>
          <line x1="35" y1="20" x2="54" y2="11" stroke="#6f42c1" strokeWidth="2" strokeLinecap="round" />
          <line x1="35" y1="20" x2="54" y2="17" stroke="#2a9d4e" strokeWidth="2" strokeLinecap="round" />
          <line x1="35" y1="20" x2="54" y2="23" stroke="#e6b422" strokeWidth="2" strokeLinecap="round" />
          <line x1="35" y1="20" x2="54" y2="29" stroke="#c8372d" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {guess === 'same' && (
        <line x1="35" y1="20" x2="54" y2="26" stroke="#c8372d" strokeWidth="2.6" strokeLinecap="round" />
      )}
      {guess === 'white' && (
        <line x1="35" y1="20" x2="54" y2="24" stroke="#f7f4eb" strokeWidth="3.2" strokeLinecap="round" />
      )}
    </svg>
  );
}
