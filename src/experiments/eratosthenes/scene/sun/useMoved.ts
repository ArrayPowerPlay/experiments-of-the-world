/** Lets a part work only when something it shows has moved, so that a resting scene computes and allocates nothing. */
import { useRef } from 'react';
import { view } from '../hands/hands';

/** Returns a question for `useFrame`: has sun, distance, third city or flat world changed since it was asked last? */
export function useMoved(): () => boolean {
  const last = useRef({ sun: NaN, distance: NaN, third: NaN, flat: NaN });
  return () => {
    const seen = last.current;
    if (seen.sun === view.sunAngleDeg && seen.distance === view.distanceStadia && seen.third === view.third && seen.flat === view.flat) return false;
    seen.sun = view.sunAngleDeg;
    seen.distance = view.distanceStadia;
    seen.third = view.third;
    seen.flat = view.flat;
    return true;
  };
}
