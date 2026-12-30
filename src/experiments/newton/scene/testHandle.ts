/**
 * What the Newton scene adds to `window.__lab`: its store, hands, smoothed view,
 * and screen pixel positions of the interactive prism, board hole, and shutter hole.
 */
import type { RootState } from '@react-three/fiber';
import { installTestHandle as installHandle, type BaseTestHandle } from '../../../lab/testHandle';
import { BOARD, HOLE } from '../layout';
import { boardHoleY, shownSetup } from '../physics';
import { newtonStore, type NewtonStore } from '../state/newtonStore';
import { hands, view } from './hands/hands';
import { boardOnScreen, knobOnScreen, prismOnScreen } from './hands/picking';
import { toScreen, type ScreenPoint, type Viewport } from './screen';

/** Extended test handle shape exposed by the Newton lesson. */
export interface NewtonTestHandle extends BaseTestHandle {
  store: NewtonStore;
  hands: typeof hands;
  view: typeof view;
  prismScreen: () => ScreenPoint & { radius: number };
  knobScreen: () => ScreenPoint & { radius: number };
  boardScreen: () => ScreenPoint & { halfW: number; halfH: number };
  holeScreen: () => ScreenPoint;
  boardHoleScreen: () => ScreenPoint;
}

/** Installs the Newton test handle when allowed and returns the cleanup function. */
export function installTestHandle(get: () => RootState): () => void {
  const viewport = (): Viewport => {
    const { camera, size } = get();
    return { camera, width: size.width, height: size.height };
  };
  const onPage = <T extends ScreenPoint>(point: T): T => {
    const box = get().gl.domElement.getBoundingClientRect();
    return { ...point, x: point.x + box.left, y: point.y + box.top };
  };

  return installHandle(get, newtonStore, (base): NewtonTestHandle => ({
    ...base,
    store: newtonStore,
    hands,
    view,
    prismScreen: () => onPage(prismOnScreen(viewport())),
    knobScreen: () => onPage(knobOnScreen(viewport())),
    boardScreen: () => onPage(boardOnScreen(viewport())),
    holeScreen: () => onPage(toScreen(viewport(), [HOLE.x, HOLE.y, 0])),
    boardHoleScreen: () => {
      const y = boardHoleY({
        glass: shownSetup.glass,
        prismTurnDeg: shownSetup.turnDeg,
        boardNm: shownSetup.boardNm,
      });
      return onPage(toScreen(viewport(), [BOARD.x, y, 0]));
    },
  }));
}
