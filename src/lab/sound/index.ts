/** Public API for shared lab sound utilities (audio context session, master volume, preference hook). */
export {
  audioSession,
  createAudioSession,
  type AudioContextLike,
  type AudioSession,
  type AudioSessionOptions,
} from './audioSession';
export { SOUND_STORAGE_KEY, soundPreference, useSound, type SoundSetting } from './preference';
