/**
 * Renders one experiment's reusable diorama miniature on the home row, placed so that its middle
 * is at x = 0 and its table top lies at y = 0. Without table, sky, lights, camera, pointer or keyboard.
 */
import type { ExperimentId } from '../../../router/routes';
import { EratosthenesMini } from './EratosthenesMini';
import { GalileoMini } from './GalileoMini';
import { MendelMini } from './MendelMini';
import { NewtonMini } from './NewtonMini';
import { RutherfordMini } from './RutherfordMini';
import { YoungMini } from './YoungMini';
import { MINIATURES } from './places';

/** Props for Miniature. */
export interface MiniatureProps {
  id: ExperimentId;
  /** True while the miniature is active in the middle; false runs no per-frame work. */
  live: boolean;
}

/** One experiment miniature, lifted so its table top rests on y = 0. */
export function Miniature({ id, live }: MiniatureProps) {
  return (
    <group name={`mini-${id}`} position={[0, MINIATURES[id].liftY, 0]}>
      {id === 'galileo' ? <GalileoMini live={live} />
        : id === 'newton' ? <NewtonMini live={live} />
        : id === 'young' ? <YoungMini live={live} />
        : id === 'mendel' ? <MendelMini live={live} />
        : id === 'rutherford' ? <RutherfordMini live={live} />
        : <EratosthenesMini live={live} />}
    </group>
  );
}
