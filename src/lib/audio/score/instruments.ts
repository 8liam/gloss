import { midiToHz } from '../theory/theory';
import { ENVELOPES } from '../synth/synth.config';
import { playFmBell, playNoise, playTone } from '../synth/voices';
import { INSTRUMENT } from './score.config';
import type { AreaMusic, DrumKind, LeadKind, NoteEvent } from './score.types';

/** Where a played note goes, and the timing context for it. */
export interface PlayContext {
  readonly ctx: BaseAudioContext;
  readonly dest: AudioNode;
  readonly time: number;
  readonly stepSeconds: number;
  readonly music: AreaMusic;
  /** 0..1, opens the pad filter. */
  readonly gloss: number;
}

function holdSeconds(note: NoteEvent, p: PlayContext): number {
  return note.lengthSteps * p.stepSeconds;
}

export function playPad(note: NoteEvent, p: PlayContext): void {
  const c = INSTRUMENT.pad;
  const cutoff = p.music.padCutoff * (c.cutoffMinScale + (1 - c.cutoffMinScale) * p.gloss);
  for (const detune of [-c.detuneCents, c.detuneCents]) {
    playTone(p.ctx, p.dest, {
      freq: midiToHz(note.midi),
      waveform: p.music.padWave,
      time: p.time,
      hold: holdSeconds(note, p),
      gain: c.gain * note.velocity,
      env: ENVELOPES.pad,
      detune,
      filter: { type: 'lowpass', freq: cutoff, q: c.q },
    });
  }
}

export function playBell(note: NoteEvent, p: PlayContext): void {
  playFmBell(p.ctx, p.dest, {
    freq: midiToHz(note.midi),
    time: p.time,
    gain: INSTRUMENT.bells.gain * note.velocity,
    decay: INSTRUMENT.bells.decay,
    ratio: p.music.bellRatio,
    index: p.music.bellIndex,
  });
}

export function playBass(note: NoteEvent, p: PlayContext): void {
  const c = INSTRUMENT.bass;
  const freq = midiToHz(note.midi);
  const hold = holdSeconds(note, p);
  playTone(p.ctx, p.dest, {
    freq,
    waveform: 'sawtooth',
    time: p.time,
    hold,
    gain: c.gain * note.velocity,
    env: ENVELOPES.bass,
    filter: { type: 'lowpass', freq: c.cutoff, q: c.q, envAmount: c.envAmount },
  });
  playTone(p.ctx, p.dest, {
    freq: freq / 2,
    waveform: 'sine',
    time: p.time,
    hold,
    gain: c.gain * c.subGain * note.velocity,
    env: ENVELOPES.bass,
  });
}

function playLeadKind(kind: LeadKind, note: NoteEvent, p: PlayContext): void {
  const c = INSTRUMENT.lead;
  const freq = midiToHz(note.midi);
  const hold = holdSeconds(note, p);
  const gain = c.gain * note.velocity;
  const vibrato = { depth: c.vibratoCents, rate: c.vibratoHz };
  switch (kind) {
    case 'flute':
      playTone(p.ctx, p.dest, { freq, waveform: 'triangle', time: p.time, hold, gain, env: ENVELOPES.lead, vibrato });
      playNoise(p.ctx, p.dest, {
        time: p.time,
        hold: hold * c.flute.noiseHoldScale,
        gain: gain * c.flute.noiseGain,
        env: ENVELOPES.lead,
        filter: { type: 'bandpass', freq: freq * c.flute.noiseFreqScale, q: c.flute.noiseQ },
      });
      return;
    case 'glass':
      playFmBell(p.ctx, p.dest, { freq, time: p.time, gain, decay: c.glassDecay, ratio: c.glassRatio, index: c.glassIndex });
      playTone(p.ctx, p.dest, { freq, waveform: 'sine', time: p.time, hold, gain: gain * c.glassSineGain, env: ENVELOPES.lead });
      return;
    case 'supersaw':
      for (const detune of c.supersawDetune) {
        playTone(p.ctx, p.dest, {
          freq,
          waveform: 'sawtooth',
          time: p.time,
          hold,
          gain: gain * c.supersaw.gainScale,
          env: ENVELOPES.lead,
          detune,
          filter: { type: 'lowpass', freq: c.cutoff, q: c.supersaw.q, envAmount: c.supersaw.envAmount },
        });
      }
      return;
    case 'kalimba':
      playFmBell(p.ctx, p.dest, { freq, time: p.time, gain, decay: c.kalimbaDecay, ratio: c.kalimba.ratio, index: c.kalimba.index });
      playTone(p.ctx, p.dest, {
        freq: freq * c.kalimba.overtoneScale,
        waveform: 'sine',
        time: p.time,
        hold: c.kalimba.overtoneHold,
        gain: gain * c.kalimba.overtoneGain,
        env: ENVELOPES.pluck,
      });
      return;
    case 'square':
      playTone(p.ctx, p.dest, {
        freq,
        waveform: 'square',
        time: p.time,
        hold,
        gain: gain * c.square.gainScale,
        env: ENVELOPES.lead,
        vibrato,
        filter: { type: 'lowpass', freq: c.cutoff, q: c.square.q, envAmount: c.square.envAmount },
      });
      return;
    case 'choir':
      for (const formant of c.choirFormants) {
        playTone(p.ctx, p.dest, {
          freq,
          waveform: 'sawtooth',
          time: p.time,
          hold,
          gain: gain * c.choirGain,
          env: ENVELOPES.pad,
          vibrato,
          filter: { type: 'bandpass', freq: formant.freq, q: formant.q },
        });
      }
      return;
    default: {
      const unreachable: never = kind;
      throw new Error(`Unknown lead kind ${String(unreachable)}`);
    }
  }
}

export function playLead(note: NoteEvent, p: PlayContext): void {
  playLeadKind(p.music.lead, note, p);
}

export function playDrum(drum: DrumKind, velocity: number, p: PlayContext): void {
  switch (drum) {
    case 'kick': {
      const c = INSTRUMENT.kick;
      playTone(p.ctx, p.dest, {
        freq: c.endHz,
        waveform: 'sine',
        time: p.time,
        hold: c.hold,
        gain: c.gain * velocity,
        env: ENVELOPES.pluck,
        glide: { from: c.startHz / c.endHz, time: c.glide },
      });
      return;
    }
    case 'snare': {
      const c = INSTRUMENT.snare;
      playNoise(p.ctx, p.dest, {
        time: p.time,
        hold: c.noiseHold,
        gain: c.gain * velocity,
        env: c.noiseEnv,
        filter: { type: 'bandpass', freq: c.noiseHz, q: c.noiseQ, sweepTo: c.softCutoff },
      });
      playTone(p.ctx, p.dest, {
        freq: c.bodyHz,
        waveform: 'triangle',
        time: p.time,
        hold: c.bodyHold,
        gain: c.bodyGain * velocity,
        env: c.bodyEnv,
      });
      return;
    }
    case 'hat': {
      const c = INSTRUMENT.hat;
      playNoise(p.ctx, p.dest, {
        time: p.time,
        hold: c.hold,
        gain: c.gain * velocity,
        env: c.env,
        filter: { type: 'highpass', freq: c.highpass, q: c.q },
      });
      return;
    }
    default: {
      const unreachable: never = drum;
      throw new Error(`Unknown drum ${String(unreachable)}`);
    }
  }
}

/** Clarity voice: one sine per note, no filter, no vibrato. */
export function playFlatNote(note: NoteEvent, gain: number, p: PlayContext): void {
  playTone(p.ctx, p.dest, {
    freq: midiToHz(note.midi),
    waveform: 'sine',
    time: p.time,
    hold: holdSeconds(note, p),
    gain: gain * note.velocity,
    env: ENVELOPES.sine,
  });
}

export function playFlatKick(velocity: number, p: PlayContext): void {
  playTone(p.ctx, p.dest, {
    freq: INSTRUMENT.flat.kickHz,
    waveform: 'sine',
    time: p.time,
    hold: INSTRUMENT.flat.kickHold,
    gain: INSTRUMENT.flat.kickGain * velocity,
    env: ENVELOPES.pluck,
  });
}
