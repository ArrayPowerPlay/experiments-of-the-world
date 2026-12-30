/**
 * Mendel and the Peas miniature for the home page: reuses the real GardenBed, both PeaPlants
 * (`YY` and `yy`), a slightly cracked PeaPod, a populated SeedTray previewing the classic
 * 3:1 F2 surprise, and optional ambient GardenLife (pollen motes + fluttering butterflies).
 *
 * NOTE: `Miniature.tsx` already wraps `<MendelMini>` inside `position={[0, MINIATURES.mendel.liftY, 0]}`,
 * so do NOT add an extra `LIFT_Y` offset here. Never mounts lights, `Table`, `CameraRig`,
 * `HandPointer`, or reads/mutates `mendelStore`.
 */
import { useCallback, useMemo } from 'react';
import { FLOWER_A_POS, FLOWER_B_POS, PARENT_A_POS, PARENT_B_POS } from '../../../experiments/mendel/layout';
import { runCross } from '../../../experiments/mendel/physics/genetics';
import { GardenBed, GardenLife } from '../../../experiments/mendel/scene/garden';
import { PeaPod, SeedTray } from '../../../experiments/mendel/scene/harvest';
import { PeaPlant } from '../../../experiments/mendel/scene/plants';
import type { Phenotype } from '../../../experiments/mendel/types';

const PREVIEW_POD_PEAS: readonly Phenotype[] = ['yellow', 'yellow', 'yellow', 'green', 'yellow'];

/**
 * Mendel monastery garden diorama miniature in a clear preview state showing both parent plants
 * (`YY` yellow and `yy` green), the brass-cradled pea pod, and sorted 3:1 preview peas in the tray.
 */
export function MendelMini({ live }: { live: boolean }) {
  const preview = useMemo(() => runCross('Yy', 'Yy', 16, 1865, false), []);
  const getSettledElapsed = useCallback(() => 10, []);

  return (
    <group name="mendel-mini">
      <GardenBed />
      <PeaPlant
        position={PARENT_A_POS}
        flowerWorldPos={FLOWER_A_POS}
        genotype="YY"
        side="left"
      />
      <PeaPlant
        position={PARENT_B_POS}
        flowerWorldPos={FLOWER_B_POS}
        genotype="yy"
        side="right"
      />
      <PeaPod
        podOpen={true}
        getOpenElapsed={getSettledElapsed}
        previewPhenotypes={PREVIEW_POD_PEAS}
      />
      <SeedTray
        seeds={preview.seeds}
        counts={preview.counts}
        podOpen={true}
        getOpenElapsed={getSettledElapsed}
        settled={true}
      />
      {live && <GardenLife />}
    </group>
  );
}
