/**
 * The dioramas in their places. The one in front of the visitor is built first, then its neighbours, then the rest, one at a
 * time and only while the row stands still, so the page appears early and no walk stutters. What the camera cannot see is not drawn.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import type { Group } from 'three';
import { STOPS } from '../../catalogue';
import { homeStore, useHome } from '../../homeStore';
import { stopX } from '../../layout';
import { Miniature } from '../minis/Miniature';
import { COVERED_SCALE, CoveredStop, YearPlate } from '../shelf';
import { nextToBuild } from './buildOrder';
import { useSession } from './session';

/** Time between two dioramas being built, milliseconds. */
const BUILD_EVERY_MS = 250;
/** Slower than this (stops per second) counts as standing. */
const STANDING = 0.02;
/** Half the width of the widest stop, with some room for its shadow. */
const STOP_HALF = 13;

/** All stops, with only the middle one alive. */
export function RowStops() {
  const session = useSession();
  const get = useThree((state) => state.get);
  const stop = useHome((state) => state.stop);
  const [built, setBuilt] = useState<ReadonlySet<number>>(() => new Set([stop]));
  const [middle, setMiddle] = useState(stop);
  const groups = useRef<(Group | null)[]>([]);

  // The goal of a walk is needed at once, however far the quiet building has come.
  if (!built.has(stop)) setBuilt(new Set([...built, stop]));

  useEffect(() => {
    if (built.size === STOPS.length) return;
    /** Builds one more, unless the visitor is on the way: then a little later. */
    const build = () => {
      const { stop: here, entering } = homeStore.getState();
      if (entering !== null || Math.abs(session.journey.speed) > STANDING) return;
      setBuilt((before) => new Set([...before, nextToBuild(before, here)]));
    };
    const timer = window.setInterval(build, BUILD_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [built, session]);

  // Prepares the materials of what has just been built, also of what is still out of sight.
  useEffect(() => {
    const { gl, scene, camera } = get();
    gl.compile(scene, camera);
  }, [built, get]);

  useFrame(() => {
    const nearest = Math.min(STOPS.length - 1, Math.max(0, Math.round(session.journey.position)));
    if (nearest !== middle) setMiddle(nearest);
    groups.current.forEach((group, i) => {
      if (group) group.visible = Math.abs(stopX(i) - session.middleX) < session.halfWidth + STOP_HALF;
    });
  }, -40);

  return STOPS.map((place, i) => built.has(i) && (
    <group key={place.id} ref={(group) => { groups.current[i] = group; }} position-x={stopX(i)}>
      {place.opens ? <Miniature id={place.opens} live={i === middle} /> : (
        <group scale={COVERED_SCALE}><CoveredStop id={place.id} live={i === middle} /></group>
      )}
      <YearPlate stop={place} />
    </group>
  ));
}
