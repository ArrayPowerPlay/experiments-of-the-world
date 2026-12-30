/**
 * What the Young double-slit scene adds to `window.__lab`: its store, smoothed setup snapshot,
 * and page-space pixel positions of the left/right shutters, micrometer knob, and screen centre.
 */
import type { RootState } from '@react-three/fiber';
import { installTestHandle as installHandle, type BaseTestHandle } from '../../../lab/testHandle';
import { SCREEN, SCREEN_X } from '../layout';
import { shownSetup } from '../physics';
import { youngStore, type YoungStore } from '../state/youngStore';
import type { ShownYoungSetup } from '../types';
import { knobOnScreen, shutterOnScreen, type BoxHit, type CircleHit } from './hands/picking';
import { toScreen, type ScreenPoint, type Viewport } from './screen';

/** Extended test handle shape exposed by the Young double-slit lesson. */
export interface YoungTestHandle extends BaseTestHandle {
  store: YoungStore;
  setup: () => ShownYoungSetup;
  leftShutterScreen: () => BoxHit;
  rightShutterScreen: () => BoxHit;
  knobScreen: () => CircleHit;
  screenCenter: () => ScreenPoint;
}

/** Installs the Young test handle when allowed and returns its cleanup function. */
export function installTestHandle(get: () => RootState): () => void {
  const viewport = (): Viewport => {
    const { camera, size } = get();
    return { camera, width: size.width, height: size.height };
  };
  const onPage = <T extends ScreenPoint>(point: T): T => {
    const box = get().gl.domElement.getBoundingClientRect();
    return { ...point, x: point.x + box.left, y: point.y + box.top };
  };

  return installHandle(get, youngStore, (base): YoungTestHandle => ({
    ...base,
    store: youngStore,
    setup: () => ({ ...shownSetup }),
    leftShutterScreen: () => onPage(shutterOnScreen(viewport(), 'left')),
    rightShutterScreen: () => onPage(shutterOnScreen(viewport(), 'right')),
    knobScreen: () => onPage(knobOnScreen(viewport())),
    screenCenter: () =>
      onPage(toScreen(viewport(), [SCREEN_X, (SCREEN.topY + SCREEN.bottomY) * 0.5, 0])),
  }));
}
