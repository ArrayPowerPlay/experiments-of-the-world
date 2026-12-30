/**
 * Header switch between real light waves and the imagined straight-line particle view.
 * Uses the shared WorldSwitch component so the imagined mode is always explicitly labelled.
 */
import { useI18n } from '../../../i18n';
import { WorldSwitch } from '../../../story/WorldSwitch';
import { youngStore, useYoung } from '../state/youngStore';
import { YOUNG_TEXTS } from '../texts';

/** Renders the real / imagined world toggle in the Young lesson header. */
export function WorldToggle() {
  const { t, pick } = useI18n();
  const imagined = useYoung((s) => s.imagined);
  return (
    <WorldSwitch
      label={t('world.label')}
      real={pick(YOUNG_TEXTS.switchReal)}
      believed={pick(YOUNG_TEXTS.switchImagined)}
      imagined={t('world.imagined')}
      value={imagined}
      onChange={youngStore.setImagined}
    />
  );
}
