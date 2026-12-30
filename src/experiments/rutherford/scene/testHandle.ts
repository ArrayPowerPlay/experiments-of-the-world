/**
 * What the Rutherford gold-foil scene adds to `window.__lab`: its store, smoothed setup snapshot,
 * and page-space pixel positions of the lead source, gold foil, forward screen, and back screen.
 */
import type { RootState } from '@react-three/fiber';
import { installTestHandle as installHandle, type BaseTestHandle } from '../../../lab/testHandle';
import { AXIS_Y, FOIL_X, SCREEN_RADIUS, SOURCE_POS } from '../layout';
import { shownSetup } from '../physics';
import { rutherfordStore, type RutherfordStore } from '../state/rutherfordStore';
import type { ShownRutherfordSetup } from '../types';
import { toScreen, type ScreenPoint, type Viewport } from './screen';

/** Extended test handle shape exposed by the Rutherford gold-foil lesson. */
export interface RutherfordTestHandle extends BaseTestHandle {
  store: RutherfordStore;
  setup: () => ShownRutherfordSetup;
  sourceScreen: () => ScreenPoint;
  foilScreen: () => ScreenPoint;
  screenFront: () => ScreenPoint;
  screenBack: () => ScreenPoint;
}

/** Installs the Rutherford test handle when allowed and returns its cleanup function. */
export function installTestHandle(get: () => RootState): () => void {
  const viewport = (): Viewport => {
    const { camera, size } = get();
    return { camera, width: size.width, height: size.height };
  };
  const onPage = (point: ScreenPoint): ScreenPoint => {
    const box = get().gl.domElement.getBoundingClientRect();
    return { x: point.x + box.left, y: point.y + box.top };
  };

  return installHandle(get, rutherfordStore, (base): RutherfordTestHandle => ({
    ...base,
    store: rutherfordStore,
    setup: () => ({ ...shownSetup }),
    sourceScreen: () => onPage(toScreen(viewport(), SOURCE_POS)),
    foilScreen: () => onPage(toScreen(viewport(), [FOIL_X, AXIS_Y, 0])),
    screenFront: () => onPage(toScreen(viewport(), [SCREEN_RADIUS, AXIS_Y, 0])),
    screenBack: () => onPage(toScreen(viewport(), [-SCREEN_RADIUS, AXIS_Y, 0])),
  }));
}
