/**
 * Header switch between the real nuclear atom and Thomson's imagined plum-pudding model.
 * Uses the shared WorldSwitch component so the imagined mode is always explicitly labelled.
 */
import { useI18n } from '../../../i18n';
import { WorldSwitch } from '../../../story/WorldSwitch';
import { rutherfordStore, useRutherford } from '../state/rutherfordStore';
import { RUTHERFORD_TEXTS } from '../texts';

/** Renders the real / imagined atomic model toggle in the Rutherford lesson header. */
export function WorldToggle() {
  const { t, pick } = useI18n();
  const model = useRutherford((s) => s.model);
  return (
    <WorldSwitch
      label={pick(RUTHERFORD_TEXTS.modelLabel)}
      real={pick(RUTHERFORD_TEXTS.modelNuclear)}
      believed={pick(RUTHERFORD_TEXTS.modelPlum)}
      imagined={t('world.imagined')}
      value={model === 'plum'}
      onChange={(on) => rutherfordStore.setModel(on ? 'plum' : 'nuclear')}
    />
  );
}
