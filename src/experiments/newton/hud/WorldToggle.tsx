/**
 * Header switch between the real world and the imagined belief that every prism stains light again.
 * Uses the shared WorldSwitch component so it always carries the "Imagined" label.
 */
import { useI18n } from '../../../i18n';
import { WorldSwitch } from '../../../story/WorldSwitch';
import { newtonStore, useNewton } from '../state/newtonStore';
import { NEWTON_TEXTS } from '../texts';

/** Renders the real / imagined world toggle in the lesson header. */
export function WorldToggle() {
  const { t, pick } = useI18n();
  const imagined = useNewton((s) => s.imagined);
  return (
    <WorldSwitch
      label={t('world.label')}
      real={pick(NEWTON_TEXTS.switchReal)}
      believed={pick(NEWTON_TEXTS.switchImagined)}
      imagined={t('world.imagined')}
      value={imagined}
      onChange={newtonStore.setImagined}
    />
  );
}
