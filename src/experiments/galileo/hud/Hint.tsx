/** One line that tells a new visitor what can be done directly on the scene. */
import { useState } from 'react';
import { useI18n } from '../../../i18n';
import { HEIGHT_START_M } from '../layout';
import { useLab } from '../state/labStore';
import type { LabState } from '../types';
import styles from './Hint.module.css';

/** True once an object was cut loose or picked up, or the beam was moved. */
function hasActed({ bodies, rigHeightM }: LabState): boolean {
  return rigHeightM !== HEIGHT_START_M || bodies.some((body) => body.mode !== 'hanging');
}

/** Shows the hint until the visitor first does something, then fades it out for good, also after "Start over". */
export function Hint() {
  const { t } = useI18n();
  const acted = useLab(hasActed);
  const [done, setDone] = useState(acted);
  if (acted && !done) setDone(true);
  return (
    <p className={styles.hint} data-done={done || undefined}>
      {t('galileo.hint')}
    </p>
  );
}
