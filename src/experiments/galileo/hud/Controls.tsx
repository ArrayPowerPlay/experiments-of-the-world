/** The brass fittings on the wooden edge: height ruler, cut, start over, pause and playback speed. */
import { useId, useReducer, useSyncExternalStore } from 'react';
import { PauseIcon, PlayIcon, ScissorsIcon, StartOverIcon } from '../../../components/icons';
import { useI18n } from '../../../i18n';
import { HEIGHT_MAX_M, HEIGHT_MIN_M } from '../layout';
import { hands } from '../scene/rig/rigCore';
import { labStore, useLab } from '../state/labStore';
import styles from './Controls.module.css';
import { useFormat } from './useFormat';

/** Playback speeds offered, in lab seconds per real second. */
const SPEEDS = [1, 0.5, 0.25, 0.1] as const;

/** Slider step in metres; one press of an arrow key moves the rig this far. */
const HEIGHT_STEP_M = 0.5;

/** Where the knob belongs: the height the beam is going to, or where it rests, on a step of the ruler. */
function knobHeight(): number {
  const heightM = hands.beamTarget() ?? labStore.getState().rigHeightM;
  return Math.round(heightM / HEIGHT_STEP_M) * HEIGHT_STEP_M;
}

/**
 * Ruler for the drop height. The knob follows the finger at once and the beam follows the knob with inertia; the number
 * beside it is always the real height of the beam. Moving the knob puts dropped objects back on their ropes.
 */
function HeightRuler() {
  const { t } = useI18n();
  const format = useFormat();
  const id = useId();
  const heightM = useLab((state) => state.rigHeightM);
  const knobM = useSyncExternalStore(labStore.subscribe, knobHeight);
  // Shows the new target at once: the store hears of it only when the beam starts to move.
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  return (
    <div className={styles.height}>
      <label htmlFor={id}>{t('lab.dropHeight')}</label>
      <input
        id={id}
        type="range"
        min={HEIGHT_MIN_M}
        max={HEIGHT_MAX_M}
        step={HEIGHT_STEP_M}
        value={knobM}
        aria-valuetext={format.metres(knobM)}
        onChange={(event) => {
          hands.moveBeamTo(event.target.valueAsNumber);
          refresh();
        }}
      />
      {/* Not announced: it runs through many values. Screen readers hear the value of the knob. */}
      <output htmlFor={id} aria-live="off">{format.metres(heightM)}</output>
    </div>
  );
}

/** Row of playback speeds; native radio buttons, so the arrow keys work. */
function SpeedChoice() {
  const { t } = useI18n();
  const format = useFormat();
  const name = useId();
  const current = useLab((state) => state.speed);
  return (
    <fieldset className={styles.speeds}>
      <legend className="sr-only">{t('lab.speed')}</legend>
      {SPEEDS.map((speed) => (
        <label key={speed}>
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={speed === current}
            onChange={() => labStore.setSpeed(speed)}
          />
          {format.times(speed)}
        </label>
      ))}
    </fieldset>
  );
}

/** All controls. "Cut" stays focusable when there is nothing to cut, so keyboard users do not lose their place. */
export function Controls() {
  const { t } = useI18n();
  const paused = useLab((state) => state.paused);
  const nothingToCut = useLab((state) => state.bodies.every((body) => body.mode !== 'hanging'));
  return (
    <div className={styles.controls}>
      <HeightRuler />
      <button type="button" className={styles.cut} aria-disabled={nothingToCut} onClick={() => labStore.cutRopes([0, 1])}>
        <ScissorsIcon />
        {t('lab.cut')}
      </button>
      <button type="button" className={styles.reset} onClick={labStore.reset} aria-label={t('lab.reset')}>
        <StartOverIcon />
        <span>{t('lab.reset')}</span>
      </button>
      <button type="button" className={styles.pause} onClick={labStore.togglePause} aria-label={t(paused ? 'lab.play' : 'lab.pause')}>
        {paused ? <PlayIcon /> : <PauseIcon />}
        <span>{t(paused ? 'lab.play' : 'lab.pause')}</span>
      </button>
      <SpeedChoice />
    </div>
  );
}
