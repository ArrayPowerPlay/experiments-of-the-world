/**
 * Galileo miniature for the home page: reuses the real Ground (no table), Tower, Life, RigMachine,
 * HeightMarks, rope meshes, and start drop objects. Never reads or mutates labStore, hands, or rigView.
 * When `live={false}`, zero `useFrame` callbacks run.
 */
import { useEffect, useLayoutEffect, useMemo } from 'react';
import { Group, Mesh, Vector3 } from 'three';
import { Ground } from '../../../experiments/galileo/scene/ground/Ground';
import { Life } from '../../../experiments/galileo/scene/life/Life';
import { releaseSharedMaterials } from '../../../experiments/galileo/scene/objects/library';
import { ObjectModel, ObjectTie } from '../../../experiments/galileo/scene/objects/ObjectModel';
import { HeightMarks } from '../../../experiments/galileo/scene/rig/HeightMarks';
import { RigMachine } from '../../../experiments/galileo/scene/rig/Rig';
import { buildKnot } from '../../../experiments/galileo/scene/rig/rigGeometry';
import { useRigMaterials } from '../../../experiments/galileo/scene/rig/rigMaterials';
import { RopeGeometry } from '../../../experiments/galileo/scene/rig/ropeMesh';
import { Tower } from '../../../experiments/galileo/scene/tower/Tower';
import { galileoStartRig } from './places';

const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);

/** Static start-state drop rig: mast, beam at 40 m, height scale, tight ropes and knots. */
function StartRig({ start }: { start: ReturnType<typeof galileoStartRig> }) {
  const materials = useRigMaterials();
  const parts = useMemo(() => {
    const machine = new RigMachine(materials);
    const knot = buildKnot();
    const ropes = start.bodies.map((body, lane) => {
      const group = new Group();
      const tube = new RopeGeometry();
      tube.setLine(body.x, body.ropeTopY, body.x, body.y + body.radius, 0);
      tube.update();
      const ropeMesh = new Mesh(tube, materials.ropes[lane]);
      ropeMesh.castShadow = ropeMesh.receiveShadow = true;
      const knotGroup = new Group();
      const knotRope = new Mesh(knot.rope, materials.ropes[lane]);
      const knotIron = new Mesh(knot.iron, materials.iron);
      knotRope.castShadow = knotRope.receiveShadow = true;
      knotIron.castShadow = knotIron.receiveShadow = true;
      knotGroup.add(knotRope, knotIron);
      knotGroup.position.set(body.x, body.y + body.radius, 0);
      knotGroup.quaternion.setFromUnitVectors(UP, DOWN);
      group.add(ropeMesh, knotGroup);
      return { group, tube };
    });
    return { machine, knot, ropes };
  }, [materials, start]);

  useLayoutEffect(() => {
    parts.machine.update({ beamY: start.beamY, beamTilt: 0, glowBeam: 0 });
  }, [parts, start.beamY]);

  useEffect(() => () => {
    parts.machine.dispose();
    parts.knot.rope.dispose();
    parts.knot.iron.dispose();
    parts.ropes.forEach((rope) => rope.tube.dispose());
  }, [parts]);

  return (
    <group>
      <primitive object={parts.machine.group} dispose={null} />
      <HeightMarks />
      {parts.ropes.map((rope, lane) => (
        <primitive key={lane} object={rope.group} dispose={null} />
      ))}
    </group>
  );
}

/** Galileo diorama in its start state (cannonball and musket ball hanging at 40 m). */
export function GalileoMini({ live }: { live: boolean }) {
  const start = useMemo(() => galileoStartRig(), []);
  useEffect(() => () => releaseSharedMaterials(), []);
  return (
    <group name="galileo-mini">
      <Ground table={false} />
      <Tower />
      <Life live={live} />
      <StartRig start={start} />
      {start.bodies.map((body) => (
        <group key={body.lane} position={[body.x, body.y, 0]}>
          <ObjectModel id={body.objectId} glow={0} />
          <ObjectTie id={body.objectId} />
        </group>
      ))}
    </group>
  );
}
