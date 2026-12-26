/** The two live objects. Where they are comes from `momentAt` through `rigView`; this file only puts the models there. */
import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import type { Group } from 'three';
import { objectOf } from '../../physics';
import { useLab } from '../../state/labStore';
import type { Lane } from '../../types';
import { ObjectModel, ObjectTie } from '../objects/ObjectModel';
import { LANES, rigView } from './rigCore';
import { keepsItsTie } from './Ropes';

/** The highlight changes in this many steps, so React redraws a few times per hover instead of on every frame. */
const GLOW_STEPS = 12;

/** One object with its tie. */
function Body({ lane }: { lane: Lane }) {
  const objectId = useLab((state) => state.bodies[lane].objectId);
  const size = useLab((state) => state.bodies[lane].tuning.size);
  const isHanging = useLab((state) => state.bodies[lane].mode === 'hanging');
  const [glow, setGlow] = useState(0);
  const group = useRef<Group>(null);

  useFrame(() => {
    const { x, y, z, roll, scale } = rigView.bodies[lane];
    const radius = objectOf({ objectId, tuning: { mass: 1, size } }).displayRadius;
    // While it grows back on the rope its attach point stays put, so it seems to be let down from the beam.
    group.current?.position.set(x, y + radius * (1 - scale), z);
    group.current?.rotation.set(0, 0, roll);
    group.current?.scale.setScalar(scale * size);
    const step = Math.round(rigView.glow[lane === 0 ? 'object0' : 'object1'] * GLOW_STEPS) / GLOW_STEPS;
    if (step !== glow) setGlow(step);
  });

  return (
    <group ref={group}>
      <ObjectModel id={objectId} glow={glow} />
      {(isHanging || keepsItsTie(objectId)) && <ObjectTie id={objectId} />}
    </group>
  );
}

/** Both live objects. */
export function Bodies() {
  return LANES.map((lane) => <Body key={lane} lane={lane} />);
}
