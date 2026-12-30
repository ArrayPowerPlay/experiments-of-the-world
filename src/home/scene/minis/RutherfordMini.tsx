/**
 * Rutherford gold-foil miniature for the home page: reuses LabBench, AlphaSource, Collimator,
 * GoldFoil, DetectorScreen (with static demo scintillation flashes), and optional LabLife.
 *
 * IMPORTANT: `Miniature.tsx` already wraps `<RutherfordMini>` inside
 * `position={[0, MINIATURES.rutherford.liftY, 0]}`. Do NOT add an extra `liftY` offset here!
 * Never mounts lights, `Table`, `CameraRig`, `HandPointer`, or reads/mutates `rutherfordStore`.
 */
import { useCallback, useRef } from 'react';
import { ENERGY_RANGE_MEV, IMPACT_RANGE } from '../../../experiments/rutherford/layout';
import { AlphaSource, Collimator, DetectorScreen, GoldFoil } from '../../../experiments/rutherford/scene/apparatus';
import { LabBench, LabLife } from '../../../experiments/rutherford/scene/lab';
import type { DetectorFlash, ShownRutherfordSetup } from '../../../experiments/rutherford/types';

/** Static showcase flashes showing mostly straight hits, a couple wide deflections, and one dramatic backscatter. */
const DEMO_FLASHES: readonly Pick<DetectorFlash, 'angleDeg' | 'kind'>[] = [
  { angleDeg: 0, kind: 'straight' },
  { angleDeg: 3, kind: 'straight' },
  { angleDeg: -2, kind: 'straight' },
  { angleDeg: 6, kind: 'straight' },
  { angleDeg: -5, kind: 'straight' },
  { angleDeg: 34, kind: 'deflected' },
  { angleDeg: -48, kind: 'deflected' },
  { angleDeg: 138, kind: 'backscatter' },
];

/** Static Rutherford gold-foil apparatus miniature for the home page timeline. */
export function RutherfordMini({ live }: { live: boolean }) {
  const setupRef = useRef<ShownRutherfordSetup>({
    impactParam: IMPACT_RANGE.start,
    energyMev: ENERGY_RANGE_MEV.start,
    zoomBlend: 0,
    plumBlend: 0,
  });
  const emptyFlashes = useCallback(() => [], []);
  const zeroTime = useCallback(() => 0, []);

  return (
    <group name="rutherford-mini">
      <LabBench />
      <AlphaSource setupRef={setupRef} />
      <Collimator setupRef={setupRef} />
      <GoldFoil setupRef={setupRef} />
      <DetectorScreen getFlashes={emptyFlashes} readTime={zeroTime} demoFlashes={DEMO_FLASHES} />
      {live && <LabLife />}
    </group>
  );
}
