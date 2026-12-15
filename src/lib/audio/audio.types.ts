import type { AreaId, AudioSettings, CharacterId, GameEvent, SimSnapshot, Vec3Tuple } from '../contracts';
import type { SfxId, UiSoundId } from './sfx/sfx.config';

export interface SfxOptions {
  /** 0..1, sound-specific (pitch, loudness). */
  readonly intensity?: number;
  /** Source-unit position. Present = played through an HRTF panner. */
  readonly position?: Vec3Tuple;
}

/** The one entry point presentation code uses. */
export interface AudioSystem {
  /** Create and resume the AudioContext. Call from a user gesture. Safe to call twice. */
  unlock(): Promise<void>;
  readonly unlocked: boolean;
  setArea(area: AreaId): void;
  /** Per frame, after the sim tick. */
  update(snapshot: SimSnapshot, dt: number): void;
  handleEvent(event: GameEvent): void;
  /** 0 = glossy, 1 = flat. Pass null to go back to deriving it from the snapshot. */
  setFlatness(flatness: number | null): void;
  /** Drive the score directly, without a snapshot (audio lab, menus). */
  setMix(speed: number, gloss: number): void;
  setMusicEnabled(enabled: boolean): void;
  setVolumes(settings: AudioSettings): void;
  playUi(id: UiSoundId): void;
  playSfx(id: SfxId, options?: SfxOptions): void;
  playChime(): void;
  /** Speak a line in a character's blip voice. Position makes it spatial. */
  blip(characterId: CharacterId, text: string, position?: Vec3Tuple): void;
  /** Camera pose in Source units and degrees. Once called, update() stops moving the listener. */
  setListener(position: Vec3Tuple, yaw: number, pitch: number): void;
  dispose(): void;
}
