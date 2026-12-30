/**
 * Visually hidden keyboard and screen-reader controls sitting beside the canvas before the
 * visible tools in tab order: cross-pollinate, split open the pea pod, and breed generation F2.
 * Focusing a control softly highlights its matching flower or pod in the 3D garden diorama.
 */
import { useI18n } from '../../../../i18n';
import { mendelStore } from '../../state/mendelStore';
import { MENDEL_TEXTS } from '../../texts';
import { hands } from './hands';
import styles from './HandControls.module.css';

/** Keyboard and screen-reader triggers for direct manipulation on the Mendel garden bench. */
export function HandControls() {
  const { pick } = useI18n();

  return (
    <div role="group" aria-label={pick(MENDEL_TEXTS.handsGroup)} className={styles.controls}>
      <button
        type="button"
        aria-label={pick(MENDEL_TEXTS.pollinateAria)}
        onFocus={() => hands.setFocus('flowerA')}
        onBlur={() => hands.setFocus(null)}
        onClick={() => mendelStore.pollinate()}
      >
        {pick(MENDEL_TEXTS.pollinate)}
      </button>
      <button
        type="button"
        aria-label={pick(MENDEL_TEXTS.openPodAria)}
        onFocus={() => hands.setFocus('pod')}
        onBlur={() => hands.setFocus(null)}
        onClick={() => mendelStore.openPod()}
      >
        {pick(MENDEL_TEXTS.openPod)}
      </button>
      <button
        type="button"
        aria-label={pick(MENDEL_TEXTS.nextGenAria)}
        onClick={() => mendelStore.crossNextGeneration()}
      >
        {pick(MENDEL_TEXTS.nextGen)}
      </button>
    </div>
  );
}
