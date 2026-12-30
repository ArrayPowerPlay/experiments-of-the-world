/**
 * The complete Mendel and the Peas 3D diorama scene: composes the warm late-afternoon Brno
 * monastery garden bed, two climbing pea plants with bamboo tripod trellises, animated golden
 * pollen arc, hinged interactive pea pod on a brass cradle, walnut sorting tray with instanced
 * seeds and live tally plaque, ambient garden life, camera rig, pointer hands, and keyboard controls.
 */
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { LabCanvas } from '../../../lab/LabCanvas';
import { Table } from '../../../scene/table/Table';
import { FLOWER_A_POS, FLOWER_B_POS, PARENT_A_POS, PARENT_B_POS, TABLE_Y } from '../layout';
import { mendelStore, useMendel } from '../state/mendelStore';
import type { Phenotype } from '../types';
import { CameraRig } from './camera/CameraRig';
import { GardenBed, GardenLife, GardenLights } from './garden';
import { HandControls } from './hands/HandControls';
import { HandPointer } from './hands/HandPointer';
import { hands } from './hands/hands';
import { PeaPod, SeedTray } from './harvest';
import { PeaPlant, PollenArc } from './plants';
import { installTestHandle } from './testHandle';

/** Subscribes to hover/focus and Mendel state so only interactive parts re-render on change. */
function InteractiveGarden() {
  const hovered = useSyncExternalStore(hands.subscribeHover, hands.getHovered, hands.getHovered);
  const parentA = useMendel((s) => s.parentA);
  const parentB = useMendel((s) => s.parentB);
  const crossed = useMendel((s) => s.crossed);
  const podOpen = useMendel((s) => s.podOpen);
  const seeds = useMendel((s) => s.seeds);
  const counts = useMendel((s) => s.counts);

  const getOpenElapsed = useCallback(() => {
    const at = mendelStore.getState().podOpenAt;
    return at !== null ? mendelStore.now() - at : -1;
  }, []);

  const previewPhenotypes = useMemo<readonly Phenotype[]>(() => {
    if (seeds.length > 0) return seeds.slice(0, 5).map((s) => s.phenotype);
    if (parentA === 'yy' && parentB === 'yy') return ['green', 'green', 'green', 'green', 'green'];
    return ['yellow', 'yellow', 'yellow', 'yellow', 'yellow'];
  }, [seeds, parentA, parentB]);

  return (
    <>
      <PeaPlant
        position={PARENT_A_POS}
        flowerWorldPos={FLOWER_A_POS}
        genotype={parentA}
        side="left"
        hovered={hovered === 'flowerA'}
        invite={!crossed}
      />
      <PeaPlant
        position={PARENT_B_POS}
        flowerWorldPos={FLOWER_B_POS}
        genotype={parentB}
        side="right"
        hovered={hovered === 'flowerB'}
        invite={!crossed}
      />
      <PollenArc />
      <PeaPod
        hovered={hovered === 'pod'}
        podOpen={podOpen}
        getOpenElapsed={getOpenElapsed}
        previewPhenotypes={previewPhenotypes}
        invite={crossed && !podOpen}
      />
      <SeedTray
        seeds={seeds}
        counts={counts}
        podOpen={podOpen}
        getOpenElapsed={getOpenElapsed}
      />
    </>
  );
}

/** Full-screen 3D canvas for Mendel and the Peas. */
export function MendelScene() {
  return (
    <>
      <LabCanvas
        advance={mendelStore.advance}
        afterTick={hands.step}
        installHandle={installTestHandle}
      >
        <GardenLights />
        <Table topY={TABLE_Y} />
        <GardenBed />
        <GardenLife />
        <InteractiveGarden />
        <HandPointer />
        <CameraRig />
      </LabCanvas>
      <HandControls />
    </>
  );
}
