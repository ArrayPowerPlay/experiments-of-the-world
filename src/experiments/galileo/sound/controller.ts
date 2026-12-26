/**
 * Coordinates the lab store clock with a SoundBackend.
 * Pure TypeScript (no React, no DOM) so tests can drive it with a fake backend.
 */
import type { LabStore } from '../state/labStore';
import type { SoundBackend } from './backend';
import { planDropEvents, planWind, selectDueEvents, type SoundEvent, type WindPlan } from './plan';

/** Options for constructing the Galileo sound controller. */
export interface GalileoSoundControllerOptions {
  lab: LabStore;
  backend: SoundBackend;
  /** Maximum delay (lab seconds) before a missed event is skipped instead of played late. */
  maxLateS?: number;
}

/** Public API of the sound controller. */
export interface GalileoSoundController {
  /** Advances sound state to the current lab clock; call once per animation frame. */
  tick: () => void;
  /** Silences output when the tab is hidden; snaps clock on return so missed drops never play late. */
  setHidden: (hidden: boolean) => void;
  /** Stops all sound, unsubscribes from the lab store, and disposes the backend. */
  dispose: () => void;
}

/** True when two WindPlan objects are equal. */
function sameWind(a: WindPlan | null, b: WindPlan): boolean {
  return a !== null && a.active === b.active && a.gain === b.gain && a.cutoffHz === b.cutoffHz;
}

/** Creates a controller bound to `lab` and `backend`. Starts at current lab time so prior drops are never played late. */
export function createGalileoSoundController(options: GalileoSoundControllerOptions): GalileoSoundController {
  const { lab, backend, maxLateS = 0.15 } = options;

  let prevLabTimeS = lab.now();
  let plannedEvents: SoundEvent[] = planDropEvents(lab.getState().bodies, lab.getState().world, lab.getState().rigHeightM);
  let lastWind: WindPlan | null = null;
  let hidden = false;
  let disposed = false;
  const playedIds = new Set<string>();
  // Mark any events already at or before the moment sound started so past drops never play late.
  for (const event of plannedEvents) {
    if (event.labTimeS <= prevLabTimeS) playedIds.add(event.id);
  }

  /** Replans events when lab state changes (release, replay, tuning, object, place). */
  const rebuildPlan = (): void => {
    const state = lab.getState();
    plannedEvents = planDropEvents(state.bodies, state.world, state.rigHeightM);
    // Prune ids that no longer belong to the active drop to keep memory flat.
    const activeIds = new Set(plannedEvents.map((e) => e.id));
    for (const id of playedIds) {
      if (!activeIds.has(id)) playedIds.delete(id);
    }
  };

  const unsubscribe = lab.subscribe(rebuildPlan);

  /** Updates wind and plays any events crossed since the last tick. */
  const tick = (): void => {
    if (disposed || hidden) return;
    const state = lab.getState();
    const wind = planWind(state.world.id, state.paused);
    if (!sameWind(lastWind, wind)) {
      lastWind = wind;
      backend.setWind(wind);
    }

    const nowLabTimeS = lab.now();
    if (nowLabTimeS < prevLabTimeS) {
      // Clock moved backwards (should not normally happen); resync safely.
      prevLabTimeS = nowLabTimeS;
      return;
    }

    if (!state.paused && nowLabTimeS >= prevLabTimeS) {
      const due = selectDueEvents(plannedEvents, prevLabTimeS, nowLabTimeS, maxLateS);
      for (const event of due) {
        if (playedIds.has(event.id)) continue;
        playedIds.add(event.id);
        backend.playEvent(event);
      }
    }
    prevLabTimeS = nowLabTimeS;
  };

  /** Silences output when the browser tab becomes hidden; resyncs clock when visible again. */
  const setHidden = (nextHidden: boolean): void => {
    if (disposed || hidden === nextHidden) return;
    hidden = nextHidden;
    if (hidden) {
      lastWind = null;
      backend.silence();
    } else {
      prevLabTimeS = lab.now();
      for (const event of plannedEvents) {
        if (event.labTimeS <= prevLabTimeS) playedIds.add(event.id);
      }
    }
  };

  /** Stops wind, releases backend resources, and unsubscribes from the lab store. */
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    unsubscribe();
    backend.silence();
    backend.dispose();
  };

  return { tick, setHidden, dispose };
}
