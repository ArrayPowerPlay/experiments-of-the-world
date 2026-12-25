/** In which order the dioramas of the row are built. */
import { STOPS } from '../../catalogue';

/** The stop to build next: the missing one nearest to `stop`, or -1 when all are there. */
export function nextToBuild(built: ReadonlySet<number>, stop: number): number {
  let best = -1;
  STOPS.forEach((_, i) => {
    if (!built.has(i) && (best < 0 || Math.abs(i - stop) < Math.abs(best - stop))) best = i;
  });
  return best;
}
