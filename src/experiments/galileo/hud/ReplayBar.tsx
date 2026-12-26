/**
 * The "Watch again" button, shown only after both objects have landed. The camera stays the visitor's own: there are no
 * fixed views to choose from, and the speeds stand in the tool bar right below.
 */
import { useI18n } from '../../../i18n';
import { labStore, useLab } from '../state/labStore';
import { ReplayIcon } from './HudIcons';
import { useReadout } from './readout';
import styles from './ReplayBar.module.css';
import { HUD_TEXTS } from './texts';

/** Renders the button when both ropes are released and both objects have landed. */
export function ReplayBar() {
  const { pick } = useI18n();
  const modes = useLab((state) => state.bodies.map((body) => body.mode));
  const readout0 = useReadout(0);
  const readout1 = useReadout(1);

  const bothLanded = modes.every((mode) => mode === 'released') && readout0.fallS !== null && readout1.fallS !== null;
  if (!bothLanded) return null;

  return (
    <div className={styles.replayBar}>
      <button type="button" className={styles.watchAgain} onClick={labStore.replay}>
        <ReplayIcon />
        <span>{pick(HUD_TEXTS.watchAgain)}</span>
      </button>
    </div>
  );
}
