/**
 * Everything that keeps the diorama alive when nobody touches it: grass, trees, clouds, sun dust and birds, all in one wind.
 * It runs on real time, not lab time, so it also moves while the experiment is paused or in slow motion.
 * Visitors who prefer reduced motion get a gentle sway and no birds.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useSyncExternalStore, type RefObject } from 'react';
import { Group, Mesh, type MeshStandardMaterial, type ShaderMaterial } from 'three';
import { createBirds } from './birds';
import { createClouds } from './clouds';
import { updateCloudShadowUniforms, type CloudShadowUniforms } from './cloudShadows';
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
  private readonly propsGroup = new Group();
  private readonly airGroup = new Group();
  private readonly wind = createWindUniforms();
  private readonly phases = createWindPhases();
  private readonly trees = createTrees(this.wind);
  private readonly grass: LifePart;
  private readonly clouds = createClouds();
  private readonly dust = createDust();
  private readonly birds = createBirds();
  private readonly parts: readonly LifePart[];
  private readonly frame: { time: number; camera: LifeFrame['camera'] | null } = { time: START_TIME, camera: null };

  constructor(private readonly cloudShadow?: CloudShadowUniforms) {
    this.grass = createGrass(this.wind, cloudShadow);
    this.parts = [this.trees, this.grass, this.clouds, this.dust, this.birds];
    this.group.name = 'life';
    this.propsGroup.name = 'life-props';
    this.airGroup.name = 'life-air';
    this.propsGroup.add(this.trees.object, this.grass.object);
    this.airGroup.add(this.clouds.object, this.dust.object, this.birds.object);
    this.group.add(this.propsGroup, this.airGroup);
  }

  /** Moves everything on by `delta` real seconds, or to `fixedTime` when given. */
  update(
    delta: number,
    camera: LifeFrame['camera'],
    reducedMotion: boolean,
    fixedTime?: number,
    propsScale = 1,
    airOpacity = 1,
  ): void {
    this.frame.time = fixedTime ?? this.frame.time + Math.min(delta, LONGEST_FRAME);
    this.frame.camera = camera;
    this.wind.uWindSway.value = reducedMotion ? REDUCED_SWAY : 1;
    applyWind(this.wind, windPhasesAt(this.frame.time, this.phases));
    if (this.cloudShadow) updateCloudShadowUniforms(this.cloudShadow, this.frame.time, airOpacity);
    for (const part of this.parts) part.update?.(this.frame as LifeFrame);

    // Only trees and grass fold during place transitions; clouds, birds, and sun dust fade out before the ground changes.
    this.propsGroup.visible = propsScale > 0.005;
    this.propsGroup.scale.set(1, Math.max(0.001, propsScale), 1);

    const showAir = airOpacity > 0.005;
    this.airGroup.visible = showAir;
    const cloudMat = (this.clouds.object as Mesh).material as ShaderMaterial;
    if (cloudMat.uniforms?.uAirOpacity) cloudMat.uniforms.uAirOpacity.value = airOpacity;
    const dustMat = (this.dust.object as Mesh).material as ShaderMaterial;
    if (dustMat.uniforms?.uAirOpacity) dustMat.uniforms.uAirOpacity.value = airOpacity;
    this.birds.object.traverse((obj) => {
      if (obj instanceof Mesh) {
        const mat = obj.material as MeshStandardMaterial;
        const faded = airOpacity < 0.999;
        if (mat.transparent !== faded) {
          mat.transparent = faded;
          mat.needsUpdate = true;
        }
        mat.opacity = airOpacity;
      }
    });
    if (reducedMotion || !showAir) this.birds.object.visible = false;
  }

  /** Frees all graphics memory. */
  dispose(): void {
    for (const part of this.parts) part.dispose();
  }
}

/** Per-frame driver mounted only while the diorama is live. */
function LifeRunner({
  living, reducedMotion, atSeconds, propsScaleRef, airOpacityRef,
}: {
  living: LivingDiorama;
  reducedMotion: boolean;
  atSeconds?: number;
  propsScaleRef?: RefObject<number>;
  airOpacityRef?: RefObject<number>;
}) {
  useFrame(({ camera }, delta) => {
    living.update(
      delta,
      camera,
      reducedMotion,
      atSeconds,
      propsScaleRef?.current ?? 1,
      airOpacityRef?.current ?? 1,
    );
  });
  return null;
}

/** Clouds, grass, trees, sun dust and birds. `atSeconds` freezes one moment; `live=false` stops per-frame work. */
export function Life({
  atSeconds, live = true, propsScaleRef, airOpacityRef, cloudShadow,
}: {
  atSeconds?: number;
  live?: boolean;
  propsScaleRef?: RefObject<number>;
  airOpacityRef?: RefObject<number>;
  cloudShadow?: CloudShadowUniforms;
}) {
  const living = useMemo(() => new LivingDiorama(cloudShadow), [cloudShadow]);
  const camera = useThree((state) => state.camera);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches);
  useLayoutEffect(() => {
    living.update(0, camera, reducedMotion, atSeconds, propsScaleRef?.current ?? 1, airOpacityRef?.current ?? 1);
  }, [living, camera, reducedMotion, atSeconds, propsScaleRef, airOpacityRef]);
  useEffect(() => () => living.dispose(), [living]);
  return (
    <>
      <primitive object={living.group} />
      {live && (
        <LifeRunner
          living={living}
          reducedMotion={reducedMotion}
          atSeconds={atSeconds}
          propsScaleRef={propsScaleRef}
          airOpacityRef={airOpacityRef}
        />
      )}
    </>
  );
}
