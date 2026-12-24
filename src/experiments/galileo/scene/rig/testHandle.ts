/**
 * A small handle on `window.__lab` for pictures of exact moments and browser tests. Exists in development, and in the
 * published build only when the address contains `?e2e`. It drives the same store as the visitor.
 */
import type { RootState } from '@react-three/fiber';
import { lessonStore, type LessonStore } from '../../lesson/lessonStore';
import { labStore, type LabStore } from '../../state/labStore';
import type { Lane } from '../../types';
import { objectOnScreen, ropeOnScreen, toScreen, type Viewport } from './picking';
import { hands, rigView } from './rigCore';
import { BEAM_END_X } from '../../layout';
import type { ScreenPoint } from './swipe';

/** What tests may use. All places are pixels in the page. */
export interface LabTestHandle {
  store: LabStore;
  /** The story: step, guess, outcome, imagined world. */
  lesson: LessonStore;
  hands: typeof hands;
  view: typeof rigView;
  /** Stops or restarts the lab clock without the visitor-visible pause. */
  freeze: (frozen: boolean) => void;
  /** Moves the lab clock forward to an exact time. It cannot go back. */
  setLabTime: (timeS: number) => void;
  /** Number of frames drawn, to wait for a new picture. */
  frames: () => number;
  bodyScreen: (lane: Lane) => (ScreenPoint & { radius: number }) | null;
  ropeScreen: (lane: Lane) => { top: ScreenPoint; bottom: ScreenPoint } | null;
  beamScreen: () => ScreenPoint;
  /** Places the camera; the camera rig may move it again on the next frame. */
  three: () => RootState;
}

declare global {
  interface Window { __lab?: LabTestHandle }
}

let frozen = false;
let frames = 0;

/** True while a test holds the clock. */
export function isClockFrozen(): boolean {
  frames += 1;
  return frozen;
}

/** Installs the handle when allowed; returns the function that removes it. */
export function installTestHandle(get: () => RootState): () => void {
  if (!import.meta.env.DEV && !new URLSearchParams(window.location.search).has('e2e')) return () => undefined;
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
  window.__lab = {
    store: labStore,
    lesson: lessonStore,
    hands,
    view: rigView,
    freeze: (value) => { frozen = value; },
    setLabTime: (timeS) => {
      const { speed, paused } = labStore.getState();
      if (paused) return;
      while (timeS - labStore.now() > 1e-9) labStore.advance(Math.min(0.1, (timeS - labStore.now()) / speed));
    },
    frames: () => frames,
    bodyScreen: (lane) => {
      const at = objectOnScreen(viewport(), lane);
      return at && onPage(at);
    },
    ropeScreen: (lane) => {
      const rope = ropeOnScreen(viewport(), lane);
      return rope && { top: onPage(rope.top), bottom: onPage(rope.bottom) };
    },
    beamScreen: () => onPage(toScreen(viewport(), (rigView.bodies[1].x + BEAM_END_X) / 2, rigView.beamY, 0)),
    three: get,
  };
  return () => { delete window.__lab; };
}
