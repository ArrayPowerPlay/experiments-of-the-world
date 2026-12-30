/**
 * Visually hidden keyboard and screen-reader controls sitting beside the canvas before
 * the visible tools in tab order: fire a particle, adjust aim offset, and toggle between
 * the lab bench and inside-the-atom view.
 */
import { useI18n } from '../../../../i18n';
import { IMPACT_RANGE } from '../../layout';
import { rutherfordStore, useRutherford } from '../../state/rutherfordStore';
import { RUTHERFORD_TEXTS } from '../../texts';
import { hands } from './hands';
import styles from './HandControls.module.css';

/** Keyboard and screen-reader triggers for direct manipulation on the Rutherford apparatus. */
export function HandControls() {
  const { pick } = useI18n();
  const zoomAtomic = useRutherford((s) => s.zoomAtomic);
  const impactParam = useRutherford((s) => s.impactParam);

  return (
    <div role="group" aria-label={pick(RUTHERFORD_TEXTS.handsGroup)} className={styles.controls}>
      <button
        type="button"
        onFocus={() => hands.setFocus('source')}
        onBlur={() => hands.setFocus(null)}
        onClick={() => rutherfordStore.fireSingle()}
      >
        {pick(RUTHERFORD_TEXTS.handFire)}
      </button>
      <button
        type="button"
        aria-pressed={zoomAtomic}
        onFocus={() => hands.setFocus('foil')}
        onBlur={() => hands.setFocus(null)}
        onClick={() => rutherfordStore.setZoomAtomic(!zoomAtomic)}
      >
        {pick(RUTHERFORD_TEXTS.handToggleView)}
      </button>
      <input
        type="range"
        aria-label={pick(RUTHERFORD_TEXTS.aimLabel)}
        min={IMPACT_RANGE.min}
        max={IMPACT_RANGE.max}
        step={0.05}
        value={impactParam}
        onFocus={() => hands.setFocus('aim')}
        onBlur={() => hands.setFocus(null)}
        onChange={(event) => rutherfordStore.setImpactParam(Number(event.target.value))}
      />
    </div>
  );
}
