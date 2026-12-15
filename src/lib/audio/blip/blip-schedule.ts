import { BLIP_TIMING, COMMA_MARKS, STOP_MARKS, VOWEL_GROUP, WORD_OR_PUNCT, type BlipVoice } from './blip.config';

export interface Blip {
  /** Seconds after the line starts. */
  readonly time: number;
  /** Semitones from the voice centre. */
  readonly semitones: number;
}

export interface BlipSchedule {
  readonly blips: readonly Blip[];
  /** Seconds until the line has finished, pauses included. */
  readonly duration: number;
}

export function countSyllables(word: string): number {
  return Math.max(1, word.match(VOWEL_GROUP)?.length ?? 0);
}

/** Deterministic pitch from the letters, so a line always "says" the same thing. */
function letterPitch(word: string, syllable: number, spread: number): number {
  if (spread === 0) return 0;
  const code = word.charCodeAt(syllable % word.length) + syllable * 31;
  return (code % (spread * 2 + 1)) - spread;
}

/** Syllable-rate blip times for a line of dialogue. */
export function blipSchedule(text: string, voice: BlipVoice): BlipSchedule {
  const slot = 1 / voice.syllablesPerSecond;
  const tokens = text.match(WORD_OR_PUNCT) ?? [];
  const blips: Blip[] = [];
  let time = 0;
  for (const token of tokens) {
    if (COMMA_MARKS.includes(token)) {
      time += BLIP_TIMING.commaPause * slot;
      continue;
    }
    if (STOP_MARKS.includes(token)) {
      time += BLIP_TIMING.stopPause * slot;
      continue;
    }
    const syllables = countSyllables(token);
    for (let s = 0; s < syllables && blips.length < BLIP_TIMING.maxBlips; s++) {
      blips.push({ time, semitones: letterPitch(token.toLowerCase(), s, voice.spread) });
      time += slot;
    }
    time += BLIP_TIMING.wordGap * slot;
  }
  if (text.trim().endsWith('?') && blips.length > 0) {
    const lifted = blips.map((b, i) =>
      i >= blips.length - 2 ? { time: b.time, semitones: b.semitones + BLIP_TIMING.questionLift } : b,
    );
    return { blips: lifted, duration: time };
  }
  return { blips, duration: time };
}
