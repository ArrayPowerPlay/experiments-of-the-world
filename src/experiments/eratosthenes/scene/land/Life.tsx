/**
 * Everything that is just alive: Nile, boat, palms, reeds, dust and kites, all in one wind. Real time, so it goes on while nothing is
 * moved; never in the lane of the shadows. Visitors who prefer reduced motion get a quarter of the sway, slow water and no birds.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import { Group } from 'three';
import type { LifeFrame, LifePart } from '../../../../scene/life/lifePart';
import { applyWind, createWindPhases, windPhasesAt } from '../../../../scene/life/wind';
import { prefersCalm } from '../hands/hands';
import { createBanks } from './banks';
import { createKites } from './kites';
import { landWind } from './landWind';
import { createNile } from './nile';
import { createSunDust } from './sunDust';

/** Share of the sway and of the speed of water and boat with reduced motion. */
const CALM = 0.25;
/** The scene opens in the middle of a breeze, with the boat in the gap between the cities. */
const START_TIME = 30;
/** After a hidden tab or a long hitch the scene goes on from where it was instead of jumping. */
const LONGEST_FRAME = 0.1;

/** All living parts of the scene. */
export function createLife(): { parts: readonly LifePart[]; birds: LifePart } {
  const birds = createKites();
  return { parts: [createBanks(), createNile(), createSunDust(), birds], birds };
}

/** Everything alive, gathered in one group with one clock. */
class LivingLand {
  readonly group = new Group();
  private readonly life = createLife();
  private readonly phases = createWindPhases();
  private readonly frame: { time: number; camera: LifeFrame['camera'] | null } = { time: START_TIME, camera: null };

  constructor() {
    this.group.name = 'life';
    this.group.add(...this.life.parts.map((part) => part.object));
  }

  /** Moves everything on by `delta` real seconds, or to `fixedTime` when given. */
  update(delta: number, camera: LifeFrame['camera'], calm: boolean, fixedTime?: number): void {
    this.frame.time = fixedTime ?? this.frame.time + Math.min(delta, LONGEST_FRAME) * (calm ? CALM : 1);
    this.frame.camera = camera;
    landWind.uWindSway.value = calm ? CALM : 1;
    applyWind(landWind, windPhasesAt(this.frame.time, this.phases));
    for (const part of this.life.parts) part.update?.(this.frame as LifeFrame);
    this.life.birds.object.visible = !calm;
  }

  /** Frees all graphics memory. */
  dispose(): void {
    for (const part of this.life.parts) part.dispose();
  }
}

/** Per-frame driver mounted only while the land is live. */
function LifeRunner({ living, atSeconds }: { living: LivingLand; atSeconds?: number }) {
  useFrame(({ camera }, delta) => living.update(delta, camera, prefersCalm(), atSeconds));
  return null;
}

/** Nile, boat, plants, dust and kites. `atSeconds` freezes one moment; `live=false` stops per-frame work. */
export function Life({ atSeconds, live = true }: { atSeconds?: number; live?: boolean }) {
  const living = useMemo(() => new LivingLand(), []);
  const camera = useThree((state) => state.camera);
  useLayoutEffect(() => {
    living.update(0, camera, prefersCalm(), atSeconds);
  }, [living, camera, atSeconds]);
  useEffect(() => () => living.dispose(), [living]);
  return (
    <>
      <primitive object={living.group} dispose={null} />
      {live && <LifeRunner living={living} atSeconds={atSeconds} />}
    </>
  );
}
