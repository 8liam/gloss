import type { CharacterId } from '../../contracts';

export interface BlipVoice {
  /** Centre pitch, MIDI. */
  readonly baseMidi: number;
  readonly waveform: OscillatorType;
  readonly syllablesPerSecond: number;
  /** Random pitch spread around the centre, semitones. */
  readonly spread: number;
  /** Blip length as a fraction of one syllable slot. */
  readonly gate: number;
  readonly gain: number;
  /** Lowpass cutoff in Hz; rounds off harsh waves. */
  readonly cutoff: number;
}

/** One voice per character. Pitch, wave and speed say who is talking before you read the name. */
export const BLIP_VOICES = {
  wren: { baseMidi: 69, waveform: 'triangle', syllablesPerSecond: 13, spread: 3, gate: 0.55, gain: 0.32, cutoff: 3200 },
  pip: { baseMidi: 81, waveform: 'square', syllablesPerSecond: 17, spread: 5, gate: 0.4, gain: 0.16, cutoff: 4200 },
  plain: { baseMidi: 55, waveform: 'sine', syllablesPerSecond: 9, spread: 0, gate: 0.7, gain: 0.4, cutoff: 1200 },
  ada: { baseMidi: 72, waveform: 'sine', syllablesPerSecond: 12, spread: 4, gate: 0.6, gain: 0.38, cutoff: 3000 },
  dash: { baseMidi: 64, waveform: 'sawtooth', syllablesPerSecond: 18, spread: 4, gate: 0.4, gain: 0.14, cutoff: 2600 },
  mika: { baseMidi: 76, waveform: 'triangle', syllablesPerSecond: 15, spread: 6, gate: 0.45, gain: 0.3, cutoff: 3800 },
  citizen: { baseMidi: 62, waveform: 'square', syllablesPerSecond: 12, spread: 3, gate: 0.5, gain: 0.12, cutoff: 2000 },
} as const satisfies Record<CharacterId, BlipVoice>;

export const BLIP_TIMING = {
  /** Pause after a word, in syllable slots. */
  wordGap: 0.35,
  /** Pause after , ; : in syllable slots. */
  commaPause: 2,
  /** Pause after . ! ? in syllable slots. */
  stopPause: 3.5,
  /** A question lifts its last blips by this many semitones. */
  questionLift: 4,
  /** A blip is held for this fraction of its gate before the release. */
  holdFraction: 0.6,
  /** Hard cap so a wall of text never floods the graph. */
  maxBlips: 120,
} as const;

export const VOWEL_GROUP = /[aeiouy]+/gi;
export const WORD_OR_PUNCT = /[\p{L}\p{N}']+|[,;:.!?]/gu;
export const COMMA_MARKS = ',;:';
export const STOP_MARKS = '.!?';
