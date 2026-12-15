import type { ModeId } from '../theory/theory.config';

export const STEM_IDS = ['pad', 'bells', 'beat', 'bass', 'lead'] as const;
export type StemId = (typeof STEM_IDS)[number];
export type MelodicStemId = Exclude<StemId, 'beat'>;

export const LEAD_KINDS = ['flute', 'glass', 'supersaw', 'kalimba', 'square', 'choir'] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

export const DRUM_KINDS = ['kick', 'snare', 'hat'] as const;
export type DrumKind = (typeof DRUM_KINDS)[number];

/** One area's musical identity. */
export interface AreaMusic {
  /** Tonic as MIDI note, in the octave pads sit in. */
  readonly rootMidi: number;
  readonly mode: ModeId;
  readonly bpm: number;
  /** Scale degrees (0-based) per bar. */
  readonly progression: readonly number[];
  /** 0 = straight, 0.33 = triplet feel. Applied to odd 16ths. */
  readonly swing: number;
  readonly seed: number;
  readonly padWave: OscillatorType;
  /** Pad lowpass cutoff in Hz at full gloss. */
  readonly padCutoff: number;
  /** FM modulator-to-carrier ratio for the plucked bells. */
  readonly bellRatio: number;
  readonly bellIndex: number;
  readonly lead: LeadKind;
  /** 0..1 chance a 16th hat plays in the breakbeat. */
  readonly hatDensity: number;
}

export interface NoteEvent {
  /** 16th-note step within the bar. */
  readonly step: number;
  readonly midi: number;
  /** 0..1. */
  readonly velocity: number;
  readonly lengthSteps: number;
}

export interface DrumEvent {
  readonly step: number;
  readonly drum: DrumKind;
  readonly velocity: number;
}

export interface Bar {
  readonly chord: readonly number[];
  readonly notes: Readonly<Record<MelodicStemId, readonly NoteEvent[]>>;
  readonly drums: readonly DrumEvent[];
}

/** A bar after the flat pass: quantised, triads only, played on sine waves. */
export interface FlatBar extends Bar {
  readonly waveform: 'sine';
  readonly grid: number;
}

export interface Arrangement {
  readonly bars: readonly Bar[];
  readonly flatBars: readonly FlatBar[];
}

export interface MixInput {
  /** Horizontal speed, u/s. */
  readonly speed: number;
  /** Gloss meter, 0..1. */
  readonly gloss: number;
}

export type StemGains = Readonly<Record<StemId, number>>;
