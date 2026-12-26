/**
 * After-images: see-through copies of the falling object at equal time steps, and a fine ladder of threads.
 * A thread runs under every copy at the height of the lowest point, which is the height that counts in this experiment.
 * Where both objects were released together, a fainter thread joins the two heights reached at the same time:
 * level threads mean "equally fast", slanted ones show how far one has fallen behind.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, InstancedMesh, MeshBasicMaterial, Object3D, Vector3, type Group } from 'three';
import { PALETTE } from '../../../../scene/look';
import { metresToUnits } from '../../layout';
import { momentAt, objectOf } from '../../physics';
import { labStore, useLab } from '../../state/labStore';
import type { BodyState, LabState, World } from '../../types';
import { ObjectModel } from '../objects/ObjectModel';
import { objectParts } from '../objects/library';
import { bodyPose, type BodyPose } from '../rig/pose';
import { STEP_S, copyStride, countPassed, planTicks, sameDrop, tickCapacity } from './afterImages';
import { copyDepth, copyOpacity, createEnhancedCopyMaterial, hasEnhancedCopy } from './copyLook';
import { pushBehind } from './copyPlace';
import type { ShownDrop } from './useShownDrop';

/** Opacity of the thread under each copy, and of the thread between the lanes. */
const MARK_OPACITY = 0.75;
const LINK_OPACITY = 0.3;
/** Thickness of the threads, scene units. */
const THREAD = 0.014;

const threadGeometry = new BoxGeometry(1, 1, 1);
const helper = new Object3D();
const pose: BodyPose = { x: 0, y: 0, z: 0, roll: 0 };

/** The place where the objects fall. */
const selectWorld = (state: LabState): World => state.world;

/** Lab seconds since the release of a drop, or -1 when there is none. */
function sinceRelease(drop: BodyState | null): number {
  return drop?.releasedAtS == null ? -1 : labStore.now() - drop.releasedAtS;
}

/** A set of fine straight threads in the plane of the lanes, drawn in one call. Never catches the pointer. */
class Threads {
  readonly mesh: InstancedMesh<BoxGeometry, MeshBasicMaterial>;

  constructor(capacity: number) {
    const material = new MeshBasicMaterial({ color: PALETTE.paper, transparent: true, depthWrite: false });
    this.mesh = new InstancedMesh(threadGeometry, material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.raycast = () => undefined;
  }

  /** Lays thread number `index` straight from one point to another. */
  lay(index: number, x0: number, y0: number, x1: number, y1: number, thickness: number): void {
    helper.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
    helper.rotation.set(0, 0, Math.atan2(y1 - y0, x1 - x0));
    helper.scale.set(Math.max(0.001, Math.hypot(x1 - x0, y1 - y0)), thickness, thickness);
    helper.updateMatrix();
    this.mesh.setMatrixAt(index, helper.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Shows the first `count` threads with the given opacity. */
  show(count: number, opacity: number): void {
    this.mesh.count = count;
    this.mesh.material.opacity = opacity;
  }

  /** Frees the memory on the graphics card; the shared box stays. */
  dispose(): void {
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

/** Threads that live as long as the component. */
function useThreads(capacity: number): Threads {
  const threads = useMemo(() => new Threads(capacity), [capacity]);
  useEffect(() => () => threads.dispose(), [threads]);
  return threads;
}

/** Copies and marks of one lane. The copies of the hanging object are mounted in advance, so the cut never stutters. */
export function LaneAfterImages({ shown }: { shown: ShownDrop }) {
  const { drop, body, visibility } = shown;
  const active = drop ?? body;
  const id = active.objectId;
  const size = active.tuning.size;
  const world = useLab(selectWorld);
  const stride = copyStride(active, world);
  const capacity = tickCapacity(active, world);
  const depth = copyDepth(id);
  const enhanced = hasEnhancedCopy(id);
  const enhancedPart = useMemo(() => (enhanced ? objectParts(id).ghost[0] ?? null : null), [enhanced, id]);
  const enhancedMaterial = useMemo(
    () => (enhanced && enhancedPart ? createEnhancedCopyMaterial(id, enhancedPart.look, copyOpacity(id, 1)) : null),
    [enhanced, id, enhancedPart],
  );
  useEffect(() => () => enhancedMaterial?.dispose(), [enhancedMaterial]);
  const ticks = useMemo(() => (drop ? planTicks(drop, world) : []), [drop, world]);
  const copies = useRef<Group>(null);
  /** True places of the copies, by copy number. */
  const places = useRef<Vector3[]>([]);
  const marks = useThreads(capacity);

  useEffect(() => {
    if (!drop || drop.releasedAtS === null) return;
    const radius = objectOf(drop).displayRadius;
    for (const [i, tick] of ticks.entries()) {
      const at = drop.releasedAtS + tick.sinceReleaseS;
      const moment = momentAt(drop, world, at);
      bodyPose(drop, moment, at, pose);
      const low = metresToUnits(moment.heightM);
      const half = tick.hasCopy ? radius * 1.05 : radius * 0.3;
      marks.lay(i, pose.x - half, low, pose.x + half, low, THREAD);
      if (tick.hasCopy) {
        const copy = copies.current?.children[i / stride];
        places.current[i / stride] = new Vector3(pose.x, pose.y, pose.z);
        copy?.rotation.set(0, 0, pose.roll);
      }
    }
  }, [drop, ticks, world, marks, stride]);

  useFrame(({ camera }) => {
    const passed = countPassed(sinceRelease(drop), ticks.length);
    marks.show(passed, MARK_OPACITY * visibility);
    const radius = objectOf(active).displayRadius;
    copies.current?.children.forEach((copy, i) => {
      const place = places.current[i];
      copy.visible = place !== undefined && i * stride < passed && (ticks[i * stride]?.hasCopy ?? false);
      if (!place || !copy.visible) return;
      copy.scale.setScalar(size * pushBehind(copy.position.copy(place), camera.position, depth * radius));
    });
  });

  return (
    <>
      <primitive object={marks.mesh} />
      <group ref={copies}>
        {Array.from({ length: Math.ceil(capacity / stride) }, (_, i) => (
          <group key={`${id}-${i}`} visible={false}>
            {enhancedPart && enhancedMaterial
              ? <mesh geometry={enhancedPart.geometry} material={enhancedMaterial} material-opacity={copyOpacity(id, visibility)} raycast={() => undefined} />
              : <ObjectModel id={id} ghost={copyOpacity(id, visibility)} />}
          </group>
        ))}
      </group>
    </>
  );
}

/** Threads that join the heights both objects reached at the same time after a common release. */
export function EqualTimeLinks({ first, second }: { first: ShownDrop; second: ShownDrop }) {
  const [a, b] = [first.drop, second.drop];
  const world = useLab(selectWorld);
  const together = a !== null && b !== null && sameDrop(a, b);
  const count = useMemo(
    () => (together ? Math.min(planTicks(a, world).length, planTicks(b, world).length) : 0),
    [a, b, together, world],
  );
  const links = useThreads(64);

  useEffect(() => {
    if (!together || a.releasedAtS === null) return;
    for (let i = 0; i < count; i += 1) {
      const at = a.releasedAtS + i * STEP_S;
      const ends = [a, b].map((body) => {
        const moment = momentAt(body, world, at);
        const { x } = bodyPose(body, moment, at, pose);
        return { x, y: metresToUnits(moment.heightM), radius: objectOf(body).displayRadius * 1.05 };
      });
      const [p, q] = ends;
      if (!p || !q) continue;
      const side = Math.sign(q.x - p.x) || 1;
      links.lay(i, p.x + side * p.radius, p.y, q.x - side * q.radius, q.y, THREAD * 0.7);
    }
  }, [a, b, together, count, world, links]);

  useFrame(() => {
    links.show(countPassed(sinceRelease(a), count), LINK_OPACITY * Math.min(first.visibility, second.visibility));
  });

  return <primitive object={links.mesh} />;
}
