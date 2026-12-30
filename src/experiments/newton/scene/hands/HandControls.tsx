/**
 * Accessible keyboard controls sitting beside the canvas before the visible tools in tab order:
 * turning the first prism and choosing the colour through the board hole when the board is up.
 */
import { useI18n } from '../../../../i18n';
import { RangeInput } from '../../hud/RangeInput';
import { useNewton } from '../../state/newtonStore';
import { NEWTON_TEXTS } from '../../texts';
import styles from './HandControls.module.css';

/** Keyboard and screen-reader sliders that glow the scene object while focused. */
export function HandControls() {
  const { pick } = useI18n();
  const board = useNewton((s) => s.board);
  return (
    <div role="group" aria-label={pick(NEWTON_TEXTS.handsGroup)} className={styles.controls}>
      <RangeInput target="prism" />
      {board && <RangeInput target="board" />}
    </div>
  );
}
