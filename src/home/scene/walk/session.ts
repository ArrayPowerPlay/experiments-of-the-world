/**
 * What the parts of the home scene share in every frame: the journey, the pointer, and the finished view and light of this frame.
 * One object per scene; never React state, because it changes with every picture.
 */
import { createContext, useContext } from 'react';
import type { ExperimentId } from '../../../router/routes';
import { FOV_DEG, type ScreenSize } from '../../../scene/camera/framing';
import { STOPS } from '../../catalogue';
import { homeStore } from '../../homeStore';
import { stopX } from '../../layout';
import { Journey } from './journey';
import { createLightState, egyptShare, lightOfExperiment, lightOfRow, mixLight } from './rowLight';
import { experimentView, flyView, walkView, type View } from './views';

/** Half the height of the picture at distance 1, and how far behind its middle the row still casts shadows. */
const HALF_FOV_TAN = Math.tan((FOV_DEG * Math.PI) / 360);
const BACK_Z = 12;

/** The moving state of one home scene. */
export class HomeSession {
  readonly journey: Journey;
  /** Stop under the pointer, or -1. */
  hoveredStop = -1;
  /** The view and the light of this frame. */
  view: View | null = null;
  readonly light = createLightState();
  /** 1 = desert, 0 = Tuscany. */
  egypt = 0;
  /** Half width of the visible row while standing. */
  halfWidth = 30;
  private exiting: ExperimentId | null;
  private readonly exitStop: number;
  private readonly rowLight = createLightState();
  private readonly goalLight = createLightState();
  private readonly calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  private timeS = 0;

  constructor() {
    const { stop, returning } = homeStore.getState();
    const startStop = STOPS[stop];
    const shouldFlyOut = returning && startStop?.opens != null && !this.calmQuery.matches;
    this.exiting = shouldFlyOut ? startStop.opens : null;
    this.exitStop = stop;
    this.journey = new Journey(stop, shouldFlyOut);
  }

  /** Seconds this scene has been alive. */
  readonly now = (): number => this.timeS;

  /** True when the visitor asked for less motion. */
  get calm(): boolean {
    return this.calmQuery.matches;
  }

  /** Moves everything by one frame. */
  readonly advance = (deltaS: number): void => {
    const { stop, entering, returning } = homeStore.getState();
    this.timeS += Math.min(deltaS, 0.1);
    this.journey.step(deltaS, { goal: stop, entering: entering !== null, calm: this.calm, hovered: this.hoveredStop === stop });
    if (this.exiting !== null) {
      if (entering !== null || stop !== this.exitStop || !returning) {
        this.exiting = null;
      } else if (this.journey.flight <= 0) {
        this.exiting = null;
        homeStore.arrive();
      }
    }
  };

  /** Works out view and light for the present window. */
  compose(size: ScreenSize): View {
    const { stop, entering } = homeStore.getState();
    const { position, lift, hover, flight } = this.journey;
    const row = walkView(position, size, lift, hover);
    const standing = walkView(stop, size, 0);
    // A fast walk is seen from a little farther away: a quarter more covers it. The size stays the same while walking.
    this.halfWidth = Math.min(36, 1.25 * (standing.distance + BACK_Z) * HALF_FOV_TAN * (size.width / size.height));
    this.egypt = egyptShare(position);
    const flightId = entering ?? this.exiting;
    if (flightId !== null && flight > 0) {
      this.view = flyView(row, experimentView(flightId, size), flight);
      lightOfRow(position, this.halfWidth, this.rowLight);
      lightOfExperiment(flightId, this.goalLight);
      mixLight(this.rowLight, this.goalLight, flight, this.light);
      this.egypt += (this.goalLight.front - this.egypt) * flight;
    } else {
      this.view = row;
      lightOfRow(position, this.halfWidth, this.light);
    }
    return this.view;
  }

  /** The place in the row that is in the middle of the picture. */
  get middleX(): number {
    return stopX(this.journey.position);
  }
}

/** Hands the session to the parts of the scene. */
export const SessionContext = createContext<HomeSession | null>(null);

/** The session of the scene this component belongs to. */
export function useSession(): HomeSession {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Home scene part used outside HomeScene');
  return session;
}
