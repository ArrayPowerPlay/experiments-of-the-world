/**
 * The world as people used to imagine it, beside the real one: a parchment scroll in a wooden frame with sepia copies of the same
 * two objects, which fall at a steady speed that depends on their weight. Draws nothing while the switch is off.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { useI18n } from '../../../../i18n';
import { lessonStore } from '../../lesson/lessonStore';
import { labStore } from '../../state/labStore';
import { useRigMaterials } from '../rig/rigMaterials';
import { ImaginedStage } from './imaginedStage';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
/** Quiet time after the scene appears before the shaders are prepared, ms. */
const WARM_UP_MS = 4000;

/** Calls `onChange` whenever the visitor's motion preference changes. */
function subscribeReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Scroll, copies and marks; reads the lesson and lab stores itself. */
export function ImaginedWorld(): ReactNode {
  const materials = useRigMaterials();
  const get = useThree((state) => state.get);
  const { language } = useI18n();
  const isCalm = useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches);
  const stage = useMemo(() => new ImaginedStage(materials), [materials]);
  useEffect(() => () => stage.dispose(), [stage]);
  useEffect(() => { void stage.setLanguage(language); }, [stage, language]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const { gl, scene, camera } = get();
      void stage.warmUp(gl, scene, camera, labStore.getState().bodies);
    }, WARM_UP_MS);
    return () => window.clearTimeout(timer);
  }, [stage, get]);
  useFrame((_, delta) => stage.update(labStore.getState(), labStore.now(), lessonStore.getState().imagined, isCalm, delta));
  return <primitive object={stage.group} dispose={null} />;
}
