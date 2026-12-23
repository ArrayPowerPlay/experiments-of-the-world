/** Small line icons, drawn here so no icon library is needed. They are decoration: the button carries the name. */
import type { ReactNode } from 'react';

/** Common frame of every icon: 24 x 24, drawn with the text colour, hidden from screen readers. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      {children}
    </svg>
  );
}

/** Open scissors. */
export function ScissorsIcon() {
  return (
    <Icon>
      <circle cx="6" cy="6.5" r="2.8" />
      <circle cx="6" cy="17.5" r="2.8" />
      <path d="M8.4 8 20 16.5M8.4 16 20 7.5" />
    </Icon>
  );
}

/** Arrow turning back to the start. */
export function StartOverIcon() {
  return (
    <Icon>
      <path d="M5 12a7.5 7.5 0 1 0 2.6-5.7L5 8.6M5 4v4.6h4.6" />
    </Icon>
  );
}

/** Two bars. */
export function PauseIcon() {
  return (
    <Icon>
      <path d="M8.5 6v12M15.5 6v12" strokeWidth="3.4" />
    </Icon>
  );
}

/** Solid triangle. */
export function PlayIcon() {
  return (
    <Icon>
      <path d="M8 5.5 18.5 12 8 18.5z" fill="currentColor" />
    </Icon>
  );
}
