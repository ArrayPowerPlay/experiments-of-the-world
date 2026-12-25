/**
 * What the home page adds to the test handle on `window.__lab` (see src/lab/testHandle.ts): the row's store and journey, and places on
 * the page. Time here is real time: `freeze` and `setLabTime` stop and move the walk and the flight.
 */
import type { RootState } from '@react-three/fiber';
import { Vector3 } from 'three';
import { installTestHandle, type BaseTestHandle } from '../../lab/testHandle';
import { homeStore, type HomeStore } from '../homeStore';
import { stopX } from '../layout';
import type { HomeSession } from './walk/session';

/** What tests may use on the home page. */
export interface HomeTestHandle extends BaseTestHandle {
  home: HomeStore;
  /** Place in the row; whole numbers are stops. */
  position: () => number;
  /** 0 = in the row, 1 = inside the experiment. */
  flight: () => number;
  /** A point in the middle of a stop's diorama, pixels in the page. */
  stopScreen: (stop: number) => { x: number; y: number };
}

/** Height above the table that is part of every diorama. */
const AIM_Y = 4;

/** Returns the function that installs the handle for one scene, for `LabCanvas`. */
export function homeHandle(session: HomeSession): (get: () => RootState) => () => void {
  return (get) => installTestHandle(get, { now: session.now, advance: session.advance, rate: () => 1 }, (base): HomeTestHandle => ({
    ...base,
    home: homeStore,
    position: () => session.journey.position,
    flight: () => session.journey.flight,
    stopScreen: (stop) => {
      const { camera, gl } = get();
      const box = gl.domElement.getBoundingClientRect();
      camera.updateMatrixWorld();
      const p = new Vector3(stopX(stop), AIM_Y, 0).project(camera);
      return { x: box.left + ((p.x + 1) / 2) * box.width, y: box.top + ((1 - p.y) / 2) * box.height };
    },
  }));
}
