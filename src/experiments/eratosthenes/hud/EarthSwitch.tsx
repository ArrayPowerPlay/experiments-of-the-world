/**
 * The switch in the header: round Earth, or the imagined flat one, on the back stage.
 * Owner: front. This is a stub, though it uses the shared switch and may stay as it is.
 */
import { useI18n } from '../../../i18n';
import { WorldSwitch } from '../../../story/WorldSwitch';
import { eraStore, useEra } from '../state/labStore';
import { ERA_TEXTS } from '../texts';

/** Connects the shared switch to the lesson. */
export function EarthSwitch() {
  const { t, pick } = useI18n();
  const flat = useEra((state) => state.flat);
  return (
    <WorldSwitch label={t('world.label')} real={pick(ERA_TEXTS.switchRound)} believed={pick(ERA_TEXTS.flatEarth)}
      imagined={t('world.imagined')} value={flat} onChange={eraStore.setFlat} />
  );
}
