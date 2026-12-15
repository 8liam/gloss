import type { AreaId } from '../../contracts';
import type { AreaMusic } from './score.types';

/**
 * Per-area key, tempo and instrument set. Every area has its own
 * pitch-class set (checked by tests/unit/audio/theory.test.ts), so moving
 * between islands always shifts harmony as well as tempo.
 */
export const AREA_MUSIC = {
  'lagoon-key': {
    rootMidi: 50, // D3
    mode: 'major',
    bpm: 100,
    progression: [0, 3, 5, 4],
    swing: 0.12,
    seed: 2008,
    padWave: 'sawtooth',
    padCutoff: 1800,
    bellRatio: 3.5,
    bellIndex: 2.2,
    lead: 'flute',
    hatDensity: 0.55,
  },
  'aquarium-plaza': {
    rootMidi: 51, // Eb3
    mode: 'lydian',
    bpm: 88,
    progression: [0, 1, 5, 1],
    swing: 0.08,
    seed: 3141,
    padWave: 'triangle',
    padCutoff: 1400,
    bellRatio: 5.01,
    bellIndex: 3,
    lead: 'glass',
    hatDensity: 0.4,
  },
  'skyrail-heights': {
    rootMidi: 45, // A2
    mode: 'major',
    bpm: 124,
    progression: [5, 3, 0, 4],
    swing: 0,
    seed: 777,
    padWave: 'sawtooth',
    padCutoff: 2600,
    bellRatio: 2,
    bellIndex: 1.6,
    lead: 'supersaw',
    hatDensity: 0.8,
  },
  'greenhouse-arcology': {
    rootMidi: 53, // F3
    mode: 'lydian',
    bpm: 92,
    progression: [0, 2, 3, 1],
    swing: 0.18,
    seed: 4242,
    padWave: 'triangle',
    padCutoff: 1200,
    bellRatio: 1.5,
    bellIndex: 1.2,
    lead: 'kalimba',
    hatDensity: 0.35,
  },
  'media-district': {
    rootMidi: 51, // Eb3
    mode: 'major',
    bpm: 116,
    progression: [3, 4, 2, 5],
    swing: 0.1,
    seed: 1999,
    padWave: 'square',
    padCutoff: 2200,
    bellRatio: 4,
    bellIndex: 2.6,
    lead: 'square',
    hatDensity: 0.7,
  },
  'the-cloud': {
    rootMidi: 54, // F#3
    mode: 'dorian',
    bpm: 128,
    progression: [0, 3, 6, 4],
    swing: 0,
    seed: 6060,
    padWave: 'sawtooth',
    padCutoff: 3000,
    bellRatio: 7.02,
    bellIndex: 2.4,
    lead: 'choir',
    hatDensity: 0.9,
  },
} as const satisfies Record<AreaId, AreaMusic>;
