import type { CharacterId } from '../../contracts';
import { midiToHz } from '../theory/theory';
import { ENVELOPES } from '../synth/synth.config';
import { playTone } from '../synth/voices';
import { BLIP_VOICES } from './blip.config';
import { blipSchedule } from './blip-schedule';

export interface BlipLine {
  /** Cut the line short, e.g. when the player skips dialogue. */
  stop(): void;
  readonly endTime: number;
}

/** Schedule a whole line of blips for one character at `time`. */
export function playBlipLine(
  ctx: BaseAudioContext,
  dest: AudioNode,
  characterId: CharacterId,
  text: string,
  time: number,
): BlipLine {
  const voice = BLIP_VOICES[characterId];
  const schedule = blipSchedule(text, voice);
  const hold = (voice.gate / voice.syllablesPerSecond) * 0.6;
  const sources = schedule.blips.map((b) =>
    playTone(ctx, dest, {
      freq: midiToHz(voice.baseMidi + b.semitones),
      waveform: voice.waveform,
      time: time + b.time,
      hold,
      gain: voice.gain,
      env: ENVELOPES.blip,
      filter: { type: 'lowpass', freq: voice.cutoff },
    }),
  );
  return {
    endTime: time + schedule.duration,
    stop() {
      const now = ctx.currentTime;
      for (const src of sources) {
        try {
          src.stop(now);
        } catch {
          // Already stopped: nothing to do.
        }
      }
    },
  };
}
