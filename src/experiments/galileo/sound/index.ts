/** Public exports for the Galileo sound module. */
export { useSound } from '../../../lab/sound';
export { GalileoSound } from './GalileoSound';
export { SOUND_TEXTS } from './texts';
export {
  impactLoudness,
  planBodyEvents,
  planDropEvents,
  planWind,
  selectDueEvents,
  type SoundEvent,
  type SoundEventKind,
  type WindPlan,
} from './plan';
export { createWebAudioBackend, scheduleEventOnContext, type SoundBackend } from './backend';
export {
  createGalileoSoundController,
  type GalileoSoundController,
  type GalileoSoundControllerOptions,
} from './controller';
