/**
 * What the Galileo scene adds to the test handle on `window.__lab` (see src/lab/testHandle.ts): its stores, the hands, and
 * the places of ropes and objects on the page. It drives the same store as the visitor.
 */
import type { RootState } from '@react-three/fiber';
import { installTestHandle as installHandle, type BaseTestHandle } from '../../../../lab/testHandle';
import { lessonStore, type LessonStore } from '../../lesson/lessonStore';
import { labStore, type LabStore } from '../../state/labStore';
import type { Lane, PlaceId } from '../../types';
import { setFrozenTransition } from '../places/placeRuntime';
import { objectOnScreen, ropeOnScreen, toScreen, type Viewport } from './picking';
import { hands, rigView } from './rigCore';
import { BEAM_END_X } from '../../layout';
import type { ScreenPoint } from './swipe';

/** What tests may use. All places are pixels in the page. */
export interface LabTestHandle extends BaseTestHandle {
  store: LabStore;
  /** The story: step, guess, outcome, imagined world. */
  lesson: LessonStore;
  hands: typeof hands;
  view: typeof rigView;
  bodyScreen: (lane: Lane) => (ScreenPoint & { radius: number }) | null;
  ropeScreen: (lane: Lane) => { top: ScreenPoint; bottom: ScreenPoint } | null;
  beamScreen: () => ScreenPoint;
  /** Freezes a place transition at an exact progress (0..1) for visual contact sheets. */
  setTransition: (from: PlaceId, to: PlaceId, progress: number, reduced?: boolean) => void;
  /** Clears a frozen place transition override. */
  clearTransition: () => void;
}

/** The lab as the shared handle needs it. */
const testedLab = {
  now: labStore.now,
  advance: labStore.advance,
  /** Lab seconds per real second, 0 while paused. */
  rate: () => (labStore.getState().paused ? 0 : labStore.getState().speed),
};

/** Installs the handle when allowed; returns the function that removes it. */
export function installTestHandle(get: () => RootState): () => void {
  /** Camera and size of this moment. */
  const viewport = (): Viewport => {
    const { camera, size } = get();
    return { camera, width: size.width, height: size.height };
  };
  /** Canvas pixels to page pixels. */
  const onPage = <T extends ScreenPoint>(point: T): T => {
    const box = get().gl.domElement.getBoundingClientRect();
    return { ...point, x: point.x + box.left, y: point.y + box.top };
  };
  return installHandle(get, testedLab, (base): LabTestHandle => ({
    ...base,
    store: labStore,
    lesson: lessonStore,
    hands,
    view: rigView,
    bodyScreen: (lane) => {
      const at = objectOnScreen(viewport(), lane);
      return at && onPage(at);
    },
    ropeScreen: (lane) => {
      const rope = ropeOnScreen(viewport(), lane);
      return rope && { top: onPage(rope.top), bottom: onPage(rope.bottom) };
    },
    beamScreen: () => onPage(toScreen(viewport(), (rigView.bodies[1].x + BEAM_END_X) / 2, rigView.beamY, 0)),
    setTransition: (from, to, progress, reduced = false) => setFrozenTransition({ from, to, progress, reduced }),
    clearTransition: () => setFrozenTransition(null),
  }));
}
