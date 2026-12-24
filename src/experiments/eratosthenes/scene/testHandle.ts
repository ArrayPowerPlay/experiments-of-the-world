/**
 * What the Eratosthenes scene adds to the test handle on `window.__lab` (see src/lab/testHandle.ts): its store, the hands, what is
 * drawn, and places on the page. It drives the same store and the same hands as the visitor.
 */
import type { RootState } from '@react-three/fiber';
import { installTestHandle as installHandle, type BaseTestHandle } from '../../../lab/testHandle';
import { placeOnEarth, shadowTip, stickTop, thirdPlaceAt, type GroundPlace } from '../layout';
import { eraStore, type EraStore } from '../state/labStore';
import { hands, view } from './hands/hands';
import { cityHandle, sunOnScreen } from './hands/picking';
import { toScreen, type ScreenPoint, type Viewport } from './screen';

/** The three places with a stick. */
export type StickPlace = 'syene' | 'alexandria' | 'third';

/** What tests may use. All places are pixels in the page. */
export interface EraTestHandle extends BaseTestHandle {
  store: EraStore;
  hands: typeof hands;
  view: typeof view;
  /** Middle of the sun ball and the radius of its hit area. */
  sunScreen: () => ScreenPoint & { radius: number };
  /** A good place to take Alexandria's stone floor. */
  cityScreen: () => ScreenPoint;
  shadowTipScreen: (place: StickPlace) => ScreenPoint;
  stickTopScreen: (place: StickPlace) => ScreenPoint;
}

/** Where a stick stands now, and the angle of its shadow. */
function stickAt(place: StickPlace): { ground: GroundPlace; shadowDeg: number } {
  const { syeneDeg, alexandriaDeg, thirdDeg } = view.readings;
  if (place === 'syene') return { ground: placeOnEarth(0), shadowDeg: syeneDeg };
  if (place === 'alexandria') return { ground: placeOnEarth(view.distanceStadia), shadowDeg: alexandriaDeg };
  return { ground: thirdPlaceAt(view.third), shadowDeg: thirdDeg };
}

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
  return installHandle(get, eraStore, (base): EraTestHandle => ({
    ...base,
    store: eraStore,
    hands,
    view,
    sunScreen: () => onPage(sunOnScreen(viewport())),
    cityScreen: () => onPage(cityHandle(viewport())),
    shadowTipScreen: (place) => {
      const { ground, shadowDeg } = stickAt(place);
      return onPage(toScreen(viewport(), shadowTip(ground, shadowDeg)));
    },
    stickTopScreen: (place) => onPage(toScreen(viewport(), stickTop(stickAt(place).ground))),
  }));
}
