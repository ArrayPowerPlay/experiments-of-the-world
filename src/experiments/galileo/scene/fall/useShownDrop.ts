/** Remembers the last drop of a lane, so that its traces can stay for comparison and then fade gently. */
import { useFrame } from '@react-three/fiber';
import { useState } from 'react';
import { useLab } from '../../state/labStore';
import type { BodyState, LabState, Lane } from '../../types';

/** Real seconds the old traces need to fade. */
const FADE_S = 0.6;
/** Fading happens in this many steps: fine enough to look smooth, few enough to be cheap. */
const FADE_STEPS = 12;

/** One lane as the fall effects see it. */
export interface ShownDrop {
  /** The present or the fading drop; null when there is nothing to show. */
  drop: BodyState | null;
  /** The object hanging, held or falling now; its copies are prepared before they are needed. */
  body: BodyState;
  /** 1 = fully visible, 0 = gone. */
  visibility: number;
}

const SELECT: readonly [(s: LabState) => BodyState, (s: LabState) => BodyState] = [(s) => s.bodies[0], (s) => s.bodies[1]];

/** Traces stay after the landing and fade as soon as the object is taken up or hung on its rope for a new drop. */
export function useShownDrop(lane: Lane): ShownDrop {
  const body = useLab(SELECT[lane]);
  const [drop, setDrop] = useState<BodyState | null>(null);
  const [left, setLeft] = useState(0);
  const falling = body.mode === 'released';

  // React's pattern for "remember the previous value": adjust the state during rendering, not in an effect.
  if (falling && drop !== body) {
    setDrop(body);
    setLeft(FADE_S);
  }

  useFrame((_, delta) => {
    if (falling || drop === null) return;
    const next = left - Math.min(delta, 0.1);
    if (next <= 0) setDrop(null);
    setLeft(Math.max(0, next));
  });

  return { drop: falling ? body : drop, body, visibility: falling ? 1 : Math.ceil((left / FADE_S) * FADE_STEPS) / FADE_STEPS };
}
