/**
 * What the Mendel and the Peas scene adds to `window.__lab`: its store, smoothed setup snapshot,
 * and page-space pixel positions of `flowerA`, `flowerB`, `pod`, and `tray`.
 */
import type { RootState } from '@react-three/fiber';
import { installTestHandle as installHandle, type BaseTestHandle } from '../../../lab/testHandle';
import { TRAY_POS } from '../layout';
import { shownSetup } from '../physics/glide';
import { mendelStore, type MendelStore } from '../state/mendelStore';
import type { ShownMendelSetup } from '../types';
import { flowerAOnScreen, flowerBOnScreen, podOnScreen, type CircleHit } from './hands/picking';
import { toScreen, type ScreenPoint, type Viewport } from './screen';

/** Extended test handle shape exposed by the Mendel and the Peas lesson. */
export interface MendelTestHandle extends BaseTestHandle {
  store: MendelStore;
  setup: () => ShownMendelSetup;
  flowerAScreen: () => CircleHit;
  flowerBScreen: () => CircleHit;
  podScreen: () => CircleHit;
  trayScreen: () => ScreenPoint;
}

/** Installs the Mendel test handle when allowed and returns its cleanup function. */
export function installTestHandle(get: () => RootState): () => void {
  const viewport = (): Viewport => {
    const { camera, size } = get();
    return { camera, width: size.width, height: size.height };
  };
  const onPage = <T extends ScreenPoint>(point: T): T => {
    const box = get().gl.domElement.getBoundingClientRect();
    return { ...point, x: point.x + box.left, y: point.y + box.top };
  };

  return installHandle(get, mendelStore, (base): MendelTestHandle => ({
    ...base,
    store: mendelStore,
    setup: () => ({ ...shownSetup }),
    flowerAScreen: () => onPage(flowerAOnScreen(viewport())),
    flowerBScreen: () => onPage(flowerBOnScreen(viewport())),
    podScreen: () => onPage(podOnScreen(viewport())),
    trayScreen: () => onPage(toScreen(viewport(), TRAY_POS)),
  }));
}
