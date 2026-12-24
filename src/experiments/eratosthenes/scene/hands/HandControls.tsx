/**
 * The same hands-on actions for keyboard and screen reader: real sliders that lie invisibly over the canvas, before the tools in the
 * tab order. The thing whose slider has the focus glows in the scene. No global shortcuts.
 */
import { useI18n } from '../../../../i18n';
import { RangeInput } from '../../hud/RangeInput';
import { ERA_TEXTS } from '../../texts';
import styles from './HandControls.module.css';

/** Sun and distance. Put it beside the canvas, not inside. */
export function HandControls() {
  const { pick } = useI18n();
  return (
    <div role="group" aria-label={pick(ERA_TEXTS.handsGroup)} className={styles.controls}>
      <RangeInput target="sun" />
      <RangeInput target="city" />
    </div>
  );
}
