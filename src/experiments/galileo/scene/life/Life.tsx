/**
 * Everything that keeps the diorama alive when nobody touches it: grass, trees, clouds, sun dust and birds, all in one wind.
 * It runs on real time, not lab time, so it also moves while the experiment is paused or in slow motion.
 * Visitors who prefer reduced motion get a gentle sway and no birds.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import { Group } from 'three';
import { createBirds } from './birds';
import { createClouds } from './clouds';
import { createDust } from './dust';
import { createGrass } from './grass';
import type { LifeFrame, LifePart } from '../../../../scene/life/lifePart';
import { createTrees } from './trees';
import { applyWind, createWindPhases, createWindUniforms, windPhasesAt } from '../../../../scene/life/wind';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const REDUCED_SWAY = 0.25;
/** The scene opens in the middle of a breeze, with clouds already on their way. */
const START_TIME = 20;
/** After a hidden tab or a long hitch the scene goes on from where it was instead of jumping. */
const LONGEST_FRAME = 0.1;

/** Calls `onChange` whenever the visitor's motion preference changes. */
function subscribeReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Everything alive, gathered in one group with one clock. */
class LivingDiorama {
  readonly group = new Group();
  private readonly wind = createWindUniforms();
  private readonly phases = createWindPhases();
  private readonly birds = createBirds();
  private readonly parts: readonly LifePart[] = [createTrees(this.wind), createGrass(this.wind), createClouds(), createDust(), this.birds];
  private readonly frame: { time: number; camera: LifeFrame['camera'] | null } = { time: START_TIME, camera: null };

  constructor() {
    this.group.name = 'life';
    this.group.add(...this.parts.map((part) => part.object));
  }

  /** Moves everything on by `delta` real seconds, or to `fixedTime` when given. */
  update(delta: number, camera: LifeFrame['camera'], reducedMotion: boolean, fixedTime?: number): void {
    this.frame.time = fixedTime ?? this.frame.time + Math.min(delta, LONGEST_FRAME);
    this.frame.camera = camera;
    this.wind.uWindSway.value = reducedMotion ? REDUCED_SWAY : 1;
    applyWind(this.wind, windPhasesAt(this.frame.time, this.phases));
    for (const part of this.parts) part.update?.(this.frame as LifeFrame);
    if (reducedMotion) this.birds.object.visible = false;
  }

  /** Frees all graphics memory. */
  dispose(): void {
    for (const part of this.parts) part.dispose();
  }
}

/** Per-frame driver mounted only while the diorama is live. */
function LifeRunner({
  living, reducedMotion, atSeconds,
}: { living: LivingDiorama; reducedMotion: boolean; atSeconds?: number }) {
  useFrame(({ camera }, delta) => living.update(delta, camera, reducedMotion, atSeconds));
  return null;
}

/** Clouds, grass, trees, sun dust and birds. `atSeconds` freezes one moment; `live=false` stops per-frame work. */
export function Life({ atSeconds, live = true }: { atSeconds?: number; live?: boolean }) {
  const living = useMemo(() => new LivingDiorama(), []);
  const camera = useThree((state) => state.camera);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches);
  useLayoutEffect(() => {
    living.update(0, camera, reducedMotion, atSeconds);
  }, [living, camera, reducedMotion, atSeconds]);
  useEffect(() => () => living.dispose(), [living]);
  return (
    <>
      <primitive object={living.group} />
      {live && <LifeRunner living={living} reducedMotion={reducedMotion} atSeconds={atSeconds} />}
    </>
  );
}
