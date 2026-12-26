/**
 * Small hand-drawn SVG icons and place miniatures for the Galileo HUD.
 * Styled to sit naturally beside the warm brass, walnut, and paper tags.
 */
import type { PlaceId } from '../types';

/** Shared decorative icon wrapper (20 x 20, hidden from screen readers). */
function SmallIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {children}
    </svg>
  );
}

/** Miniature drawing representing one of the four drop places. */
export function PlaceIcon({ place }: { place: PlaceId }) {
  switch (place) {
    case 'earth':
      return (
        <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" style={{ flexShrink: 0 }}>
          <circle cx="14" cy="14" r="12" fill="#e6eef2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M5 19.5c3-2 6-2.5 9-2.5s6 .5 9 2.5" fill="#7aa06a" stroke="currentColor" strokeWidth="1.2" />
          <g transform="rotate(8 14 14)">
            <rect x="11.5" y="6.5" width="5" height="12" rx="0.8" fill="#efe3ca" stroke="currentColor" strokeWidth="1.3" />
            <line x1="11.5" y1="10.2" x2="16.5" y2="10.2" stroke="currentColor" strokeWidth="1" />
            <line x1="11.5" y1="13.8" x2="16.5" y2="13.8" stroke="currentColor" strokeWidth="1" />
            <rect x="12.5" y="4.5" width="3" height="2" rx="0.4" fill="#efe3ca" stroke="currentColor" strokeWidth="1.1" />
          </g>
        </svg>
      );
    case 'vacuum':
      return (
        <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" style={{ flexShrink: 0 }}>
          <circle cx="14" cy="14" r="12" fill="#eceae3" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8.5 19v-6.5a5.5 5.5 0 0 1 11 0V19" fill="#d9edf2" fillOpacity="0.85" stroke="currentColor" strokeWidth="1.5" />
          <rect x="7" y="19" width="14" height="2.6" rx="1" fill="#b48b3e" stroke="currentColor" strokeWidth="1.2" />
          <path d="M11 10.5c0-1.4.9-2.5 2-2.9" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="14" cy="13.5" r="1.4" fill="currentColor" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" style={{ flexShrink: 0 }}>
          <circle cx="14" cy="14" r="12" fill="#1e2430" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="14" cy="14" r="7.5" fill="#d6d4cd" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="11.5" cy="12" r="1.8" fill="#b4b1a8" />
          <circle cx="16.5" cy="16" r="2.2" fill="#b4b1a8" />
          <circle cx="15.8" cy="10.8" r="1" fill="#b4b1a8" />
          <circle cx="7.5" cy="7.5" r="0.8" fill="#fff2cf" />
          <circle cx="21" cy="8.5" r="0.7" fill="#fff2cf" />
        </svg>
      );
    case 'mars':
      return (
        <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true" style={{ flexShrink: 0 }}>
          <circle cx="14" cy="14" r="12" fill="#d9a16c" stroke="currentColor" strokeWidth="1.6" />
          <path d="M4.5 18h5l2-3.5h5l2 3.5h5" fill="#a84e2c" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M4.5 18c2.2 4 5.7 6 9.5 6s7.3-2 9.5-6z" fill="#b75b35" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="9.5" cy="9.5" r="2" fill="#f7e2be" opacity="0.75" />
        </svg>
      );
  }
}

/** Small sliders icon for the paper-tag adjust toggle. */
export function TuneIcon() {
  return (
    <SmallIcon>
      <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="17" r="2" />
    </SmallIcon>
  );
}

/** Speaker icon with waves when sound is enabled. */
export function SoundOnIcon() {
  return (
    <SmallIcon>
      <path d="M5 10h3.5L13 6v12l-4.5-4H5z" fill="currentColor" />
      <path d="M16.5 9.2a4.2 4.2 0 0 1 0 5.6M19 6.8a7.4 7.4 0 0 1 0 10.4" />
    </SmallIcon>
  );
}

/** Speaker icon with an X when sound is off. */
export function SoundOffIcon() {
  return (
    <SmallIcon>
      <path d="M5 10h3.5L13 6v12l-4.5-4H5z" fill="currentColor" />
      <path d="m16.5 9.5 4 5m0-5-4 5" />
    </SmallIcon>
  );
}

/** Share / link icon. */
export function ShareIcon() {
  return (
    <SmallIcon>
      <circle cx="17.5" cy="6" r="2.5" />
      <circle cx="6.5" cy="12" r="2.5" />
      <circle cx="17.5" cy="18" r="2.5" />
      <path d="m8.8 10.8 6.4-3.6M8.8 13.2l6.4 3.6" />
    </SmallIcon>
  );
}

/** Circular replay arrow icon. */
export function ReplayIcon() {
  return (
    <SmallIcon>
      <path d="M5 12a7 7 0 1 1 2.2 5.1M5 12V7.5M5 12h4.5" />
      <path d="M11 9.5 15.2 12 11 14.5z" fill="currentColor" stroke="none" />
    </SmallIcon>
  );
}
