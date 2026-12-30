/**
 * Visually hidden keyboard and screen-reader controls sitting beside the canvas before the
 * visible tools in tab order: toggle left/right shutters and turn the micrometer knob.
 * Focusing a control softly highlights its matching brass part on the 3D optical bench.
 */
import { useI18n } from '../../../../i18n';
import { SEPARATION_RANGE_UM } from '../../layout';
import { youngStore, useYoung } from '../../state/youngStore';
import { YOUNG_TEXTS } from '../../texts';
import { hands } from './hands';
import styles from './HandControls.module.css';

/** Keyboard and screen-reader triggers for direct manipulation on the Young bench. */
export function HandControls() {
  const { pick } = useI18n();
  const leftOpen = useYoung((s) => s.leftOpen);
  const rightOpen = useYoung((s) => s.rightOpen);
  const separation = useYoung((s) => s.slitSeparationUm);

  return (
    <div role="group" aria-label={pick(YOUNG_TEXTS.handsGroup)} className={styles.controls}>
      <button
        type="button"
        aria-pressed={!leftOpen}
        onFocus={() => hands.setFocus('left')}
        onBlur={() => hands.setFocus(null)}
        onClick={() => youngStore.setLeftOpen(!leftOpen)}
      >
        {leftOpen ? pick(YOUNG_TEXTS.coverLeft) : pick(YOUNG_TEXTS.openLeft)}
      </button>
      <button
        type="button"
        aria-pressed={!rightOpen}
        onFocus={() => hands.setFocus('right')}
        onBlur={() => hands.setFocus(null)}
        onClick={() => youngStore.setRightOpen(!rightOpen)}
      >
        {rightOpen ? pick(YOUNG_TEXTS.coverRight) : pick(YOUNG_TEXTS.openRight)}
      </button>
      <input
        type="range"
        aria-label={pick(YOUNG_TEXTS.separation)}
        min={SEPARATION_RANGE_UM.min}
        max={SEPARATION_RANGE_UM.max}
        step={5}
        value={Math.round(separation)}
        onFocus={() => hands.setFocus('knob')}
        onBlur={() => hands.setFocus(null)}
        onChange={(event) => youngStore.setSlitSeparation(Number(event.target.value))}
      />
    </div>
  );
}
