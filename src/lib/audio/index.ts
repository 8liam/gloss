/**
 * GLOSS audio. Import from here only. No AudioContext exists until
 * `AudioSystem.unlock()` runs inside a user gesture.
 */
export { createAudioSystem } from './audio-system';
export type { AudioSystem, SfxOptions } from './audio.types';
export { SFX_IDS, UI_SOUND_IDS, type SfxId, type UiSoundId } from './sfx/sfx.config';
export { AREA_MUSIC } from './score/areas.config';
export { STEM_IDS, type StemId } from './score/score.types';
