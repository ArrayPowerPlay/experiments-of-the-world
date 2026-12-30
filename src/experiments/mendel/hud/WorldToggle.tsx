/**
 * Header switch between real discrete-allele genetics and the imagined blending-paint world.
 * Uses the shared WorldSwitch component so the imagined mode is always explicitly labelled.
 */
import { useI18n } from '../../../i18n';
import { WorldSwitch } from '../../../story/WorldSwitch';
import { mendelStore, useMendel } from '../state/mendelStore';
import { MENDEL_TEXTS } from '../texts';

/** Renders the real / imagined world toggle in the Mendel lesson header. */
export function WorldToggle() {
  const { t, pick } = useI18n();
  const imagined = useMendel((s) => s.imagined);
  return (
    <WorldSwitch
      label={t('world.label')}
      real={pick(MENDEL_TEXTS.switchReal)}
      believed={pick(MENDEL_TEXTS.switchImagined)}
      imagined={t('world.imagined')}
      value={imagined}
      onChange={mendelStore.setImagined}
    />
  );
}
