/** The paper tag of one rope: which object hangs there, and its live height, speed and fall time. */
import { useId } from 'react';
import { useI18n } from '../../../i18n';
import { OBJECTS } from '../physics';
import { labStore, useLab } from '../state/labStore';
import type { Lane, ObjectId } from '../types';
import styles from './RopeTag.module.css';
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
  const { t } = useI18n();
  const format = useFormat();
  const id = useId();
  const objectId = useLab((state) => state.bodies[lane].objectId);
  const hanging = useLab((state) => state.bodies[lane].mode === 'hanging');
  const { heightM, speedMps, fallS } = useReadout(lane);
  const objectName = t(`object.${objectId}`);

  return (
    <div role="group" aria-labelledby={`${id}-rope`} className={styles.tag} data-lane={lane}>
      <Twine cut={!hanging} />
      <div className={styles.paper}>
        <div className={styles.top}>
          <label id={`${id}-rope`} htmlFor={`${id}-object`}>
            {t(`lab.rope.${lane}`)}
          </label>
          <span>{format.mass(OBJECTS[objectId].massKg)}</span>
        </div>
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
