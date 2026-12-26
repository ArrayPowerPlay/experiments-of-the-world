/** The paper tag of one rope: which object hangs there, live numbers, and a fold-out to adjust mass and size. */
import { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '../../../i18n';
import { OBJECTS, objectOf } from '../physics';
import { labStore, useLab } from '../state/labStore';
import type { Lane, ObjectId } from '../types';
import { TuneIcon } from './HudIcons';
import styles from './RopeTag.module.css';
import { HUD_TEXTS } from './texts';
import { MASS_MAX, MASS_MIN, SIZE_MAX, SIZE_MIN, factorToSlider, sliderToFactor } from './tuningScale';
import { useFormat } from './useFormat';
import { useReadout } from './readout';

const OBJECT_IDS = Object.keys(OBJECTS) as ObjectId[];

/** The twine the tag hangs on: whole while the object hangs, frayed once the rope is cut. */
function Twine({ cut }: { cut: boolean }) {
  return (
    <svg className={styles.twine} viewBox="0 0 40 44" aria-hidden="true">
      {cut ? (
        <path d="M20 38C15 30 24 27 21 20C20 17 23 15 26 15M21 20C19 17 17 16 15 17M21 20C21 16 21 14 22 11" />
      ) : (
        <path d="M20 38C13 28 18 14 20 0M20 38C27 28 21 14 20 0" />
      )}
    </svg>
  );
}

/** Tag of one lane. The landing is announced once to screen readers; the running digits are not. */
export function RopeTag({ lane }: { lane: Lane }) {
  const { pick, t } = useI18n();
  const format = useFormat();
  const id = useId();
  const panelId = `${id}-adjust`;
  const massId = `${id}-mass`;
  const sizeId = `${id}-size`;
  const body = useLab((state) => state.bodies[lane]);
  const objectId = body.objectId;
  const tuning = body.tuning;
  const tuned = tuning.mass !== 1 || tuning.size !== 1;
  const hanging = body.mode === 'hanging';
  const { heightM, speedMps, fallS } = useReadout(lane);
  const objectName = t(`object.${objectId}`);
  const realMass = objectOf(body).massKg;

  const [adjustOpen, setAdjustOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const adjustBtnRef = useRef<HTMLButtonElement>(null);

  const closeAdjust = (restoreFocus: boolean) => {
    setAdjustOpen(false);
    if (restoreFocus) adjustBtnRef.current?.focus();
  };

  useEffect(() => {
    if (!adjustOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeAdjust(true);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        closeAdjust(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [adjustOpen]);

  const adjustLabel = pick(HUD_TEXTS.adjustLabel).replace('{object}', objectName);

  return (
    <div ref={rootRef} role="group" aria-labelledby={`${id}-rope`} className={styles.tag} data-lane={lane}>
      <Twine cut={!hanging} />
      {adjustOpen && (
        <div
          id={panelId}
          className={styles.adjustPopover}
          role="group"
          aria-label={adjustLabel}
        >
          <div className={styles.adjustRow}>
            <div className={styles.adjustHeader}>
              <label htmlFor={massId}>{pick(HUD_TEXTS.mass)}</label>
              <output htmlFor={massId}>
                {format.mass(realMass)} · {format.times(Number(tuning.mass.toFixed(2)))}
              </output>
            </div>
            <input
              id={massId}
              type="range"
              min={-1}
              max={1}
              step={0.01}
              value={factorToSlider(tuning.mass, MASS_MIN, MASS_MAX)}
              aria-valuetext={`${format.mass(realMass)} (${format.times(Number(tuning.mass.toFixed(2)))})`}
              onChange={(event) => {
                const nextMass = sliderToFactor(event.target.valueAsNumber, MASS_MIN, MASS_MAX);
                labStore.setTuning(lane, { mass: nextMass, size: tuning.size });
              }}
            />
          </div>

          <div className={styles.adjustRow}>
            <div className={styles.adjustHeader}>
              <label htmlFor={sizeId}>{pick(HUD_TEXTS.size)}</label>
              <output htmlFor={sizeId}>
                {format.times(Number(tuning.size.toFixed(2)))}
                {tuning.size === 1 ? ` (${pick(HUD_TEXTS.realValue)})` : ''}
              </output>
            </div>
            <input
              id={sizeId}
              type="range"
              min={-1}
              max={1}
              step={0.01}
              value={factorToSlider(tuning.size, SIZE_MIN, SIZE_MAX)}
              aria-valuetext={format.times(Number(tuning.size.toFixed(2)))}
              onChange={(event) => {
                const nextSize = sliderToFactor(event.target.valueAsNumber, SIZE_MIN, SIZE_MAX);
                labStore.setTuning(lane, { mass: tuning.mass, size: nextSize });
              }}
            />
          </div>

          <button
            type="button"
            className={styles.resetTuning}
            disabled={!tuned}
            onClick={() => labStore.setTuning(lane, { mass: 1, size: 1 })}
          >
            {pick(HUD_TEXTS.resetTuning)}
          </button>
        </div>
      )}
      <div className={styles.paper}>
        <div className={styles.top}>
          <label id={`${id}-rope`} htmlFor={`${id}-object`}>
            {t(`lab.rope.${lane}`)}
          </label>
          <span>{format.mass(realMass)}</span>
        </div>
        <div className={styles.selectRow}>
          <select
            id={`${id}-object`}
            className={styles.select}
            value={objectId}
            onChange={(event) => labStore.setObject(lane, event.target.value as ObjectId)}
          >
            {OBJECT_IDS.map((option) => (
              <option key={option} value={option}>
                {t(`object.${option}`)}
              </option>
            ))}
          </select>
          <button
            ref={adjustBtnRef}
            type="button"
            className={styles.adjustBtn}
            data-tuned={tuned || undefined}
            aria-expanded={adjustOpen}
            aria-controls={adjustOpen ? panelId : undefined}
            aria-label={adjustLabel}
            onClick={() => setAdjustOpen((prev) => !prev)}
          >
            <TuneIcon />
          </button>
        </div>
        <dl className={styles.numbers}>
          <div>
            <dt>{t('lab.height')}</dt>
            <dd data-testid={`height-${lane}`}>{format.metres(heightM)}</dd>
          </div>
          <div>
            <dt>{t('lab.fallSpeed')}</dt>
            <dd data-testid={`speed-${lane}`}>{format.metresPerSecond(speedMps)}</dd>
          </div>
          <div>
            <dt>{t('lab.landing')}</dt>
            <dd data-testid={`fall-time-${lane}`} data-landed={fallS !== null || undefined}>
              {fallS === null ? (
                <>
                  <span aria-hidden="true">–</span>
                  <span className="sr-only">{t('lab.notLanded')}</span>
                </>
              ) : (
                format.seconds(fallS)
              )}
            </dd>
          </div>
        </dl>
      </div>
      <p role="status" className="sr-only">
        {fallS !== null && t('lab.landedMessage', { object: objectName, time: format.seconds(fallS) })}
      </p>
    </div>
  );
}
