/**
 * The same hands-on actions for keyboard and screen reader: real buttons and a slider that lie invisibly over the
 * canvas. The focused one lights up in the scene. No global shortcuts: keys work only on the focused control.
 */
import { useCallback, useEffect, useReducer, useSyncExternalStore, type KeyboardEvent } from 'react';
import { formatMessage, useI18n } from '../../../../i18n';
import { HEIGHT_MAX_M, HEIGHT_MIN_M } from '../../layout';
import { labStore, useLab } from '../../state/labStore';
import type { Lane } from '../../types';
import styles from './RigControls.module.css';
import { hands, LANES, rigFocus, rigView, type RigTarget } from './rigCore';
import { RIG_TEXTS } from './texts';

/** One key press moves a held object this far: metres up or down, scene units sideways. */
const STEP = { heightM: 1, x: 0.15 };

/** Marks a control as focused in the scene; the returned props go on the DOM element. */
function sceneFocus(target: RigTarget) {
  return {
    onFocus: () => { rigFocus.keyboard = target; },
    onBlur: () => { if (rigFocus.keyboard === target) rigFocus.keyboard = null; },
  };
}

/** Button that picks an object up, carries it with the arrow keys and lets it go. */
function ObjectControl({ lane }: { lane: Lane }) {
  const { t, pick } = useI18n();
  const objectId = useLab((state) => state.bodies[lane].objectId);
  const isHeld = useLab((state) => state.bodies[lane].mode === 'held');
  const target: RigTarget = lane === 0 ? 'object0' : 'object1';
  const { onFocus, onBlur } = sceneFocus(target);
  const object = `${t(`object.${objectId}`)} (${t(`lab.rope.${lane}`)})`;

  /** Lets go when this button is the one holding the object. */
  const release = useCallback(() => {
    if (!rigFocus.active.has(target) || labStore.getState().bodies[lane].mode !== 'held') return;
    rigFocus.active.delete(target);
    hands.letGo(lane);
  }, [lane, target]);
  // Leaving the page removes the button without a blur.
  useEffect(() => release, [release]);
  /** Enter, Space or a screen reader's click. */
  const toggle = () => {
    if (labStore.getState().bodies[lane].mode === 'held') {
      release();
      return;
    }
    hands.grab(lane, rigView.bodies[lane].x);
    rigFocus.active.add(target);
  };
  /** Arrow keys move the object while it is held here. */
  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, readonly [number, number]> = {
      ArrowUp: [STEP.heightM, 0], ArrowDown: [-STEP.heightM, 0], ArrowLeft: [0, -STEP.x], ArrowRight: [0, STEP.x],
    };
    const move = moves[event.key];
    if (!move || !rigFocus.active.has(target)) return;
    event.preventDefault();
    hands.moveBy(lane, ...move);
  };
  return (
    <button type="button" aria-describedby="rig-carry-help" onClick={toggle} onKeyDown={onKeyDown} onFocus={onFocus}
      onBlur={() => { onBlur(); release(); }}>
      {formatMessage(pick(isHeld ? RIG_TEXTS.letGo : RIG_TEXTS.pickUp), { object })}
    </button>
  );
}

/** Button that cuts one rope. Stays focusable when there is nothing to cut, so the focus is never lost. */
function RopeControl({ lane }: { lane: Lane }) {
  const { t, pick } = useI18n();
  const isWhole = useLab((state) => state.bodies[lane].mode === 'hanging');
  return (
    <button type="button" aria-disabled={!isWhole} onClick={() => labStore.cutRopes([lane])} {...sceneFocus(lane === 0 ? 'rope0' : 'rope1')}>
      {formatMessage(pick(RIG_TEXTS.cut), { rope: t(`lab.rope.${lane}`) })}
    </button>
  );
}

/** The wanted height of the beam: where it is going, or where it rests. */
function wantedHeight(): number {
  return Math.round((hands.beamTarget() ?? labStore.getState().rigHeightM) * 2) / 2;
}

/** Slider for the height of the beam. The beam follows with its usual inertia. */
function BeamControl() {
  const { t, pick } = useI18n();
  const heightM = useSyncExternalStore(labStore.subscribe, wantedHeight);
  // The new target must show at once, before the beam has begun to move and told the store.
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  return (
    <input type="range" min={HEIGHT_MIN_M} max={HEIGHT_MAX_M} step={0.5} value={heightM} aria-label={pick(RIG_TEXTS.beam)}
      aria-valuetext={t('lab.metres', { value: heightM })} onChange={(event) => {
        hands.moveBeamTo(event.target.valueAsNumber);
        refresh();
      }} {...sceneFocus('beam')} />
  );
}

/** All keyboard controls of the rig. Put it beside the canvas, not inside. */
export function RigControls() {
  const { pick } = useI18n();
  useEffect(() => () => { rigFocus.keyboard = null; }, []);
  return (
    <div role="group" aria-label={pick(RIG_TEXTS.group)} className={styles.controls}>
      <p id="rig-carry-help" className={styles.item}>{pick(RIG_TEXTS.carryHelp)}</p>
      {LANES.map((lane) => <ObjectControl key={`object${lane}`} lane={lane} />)}
      {LANES.map((lane) => <RopeControl key={`rope${lane}`} lane={lane} />)}
      <BeamControl />
    </div>
  );
}
