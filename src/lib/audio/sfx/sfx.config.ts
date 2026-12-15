import type { AreaId } from '../../contracts';

export const UI_SOUND_IDS = ['click', 'hover', 'confirm', 'back'] as const;
export type UiSoundId = (typeof UI_SOUND_IDS)[number];

export const SFX_IDS = [
  'bubble-pop',
  'glass-chime',
  'jump',
  'checkpoint',
  'orb-pickup',
  'orb-delivery',
  'collectible',
  'strike-1',
  'strike-2',
  'flattener-alert',
  'maglev-pass',
  'restore-bloom',
  'route-finish',
  'quest-complete',
] as const;
export type SfxId = (typeof SFX_IDS)[number];

/** Landing chime: only above this fall speed (u/s) or ground speed. */
export const LANDING = {
  minFallSpeed: 280,
  minSpeed: 380,
  /** MIDI root of the chime at rest; speed lifts it by up to `pitchRange` semitones. */
  baseMidi: 79,
  pitchRange: 14,
  pentatonic: [0, 2, 4, 7, 9, 12, 14, 16],
  glassRatio: 3.73,
  stagger: 0.035,
} as const;

/** Ambience bed level per area, 0..1. */
export interface AreaAmbience {
  readonly water: number;
  readonly maglev: number;
  readonly hum: number;
  readonly bubbles: number;
}

export const AREA_AMBIENCE = {
  'lagoon-key': { water: 0.9, maglev: 0.25, hum: 0, bubbles: 0.4 },
  'aquarium-plaza': { water: 1, maglev: 0, hum: 0.1, bubbles: 1 },
  'skyrail-heights': { water: 0.15, maglev: 1, hum: 0.15, bubbles: 0 },
  'greenhouse-arcology': { water: 0.45, maglev: 0, hum: 0, bubbles: 0.3 },
  'media-district': { water: 0.1, maglev: 0.4, hum: 0.35, bubbles: 0 },
  'the-cloud': { water: 0, maglev: 0, hum: 1, bubbles: 0 },
} as const satisfies Record<AreaId, AreaAmbience>;

export const AMBIENCE = {
  seed: 515,
  /** Wind level follows speed^1.5; the hiss follows speed^2, so it only shows up when fast. */
  windGainExponent: 1.5,
  hissExponent: 2,
  /** Area crossfades are this many times slower than wind smoothing. */
  areaSmoothingScale: 4,
  /** First distant maglev arrives after this fraction of a normal gap. */
  firstMaglevFraction: 0.5,
  /** Seconds ahead of now that random bubbles and maglevs are booked. */
  eventLead: 0.01,
  wind: { baseHz: 260, speedHz: 1900, q: 0.9, gain: 0.42, hissGain: 0.12, hissHz: 5200, gustHz: 0.17, gustDepth: 160 },
  water: { cutoff: 480, gain: 0.32, swellHz: 0.11, swellDepth: 0.4, shimmerHz: 2400, shimmerGain: 0.04 },
  hum: { hz: 49, gain: 0.08, airHz: 900, airGain: 0.05 },
  /** Bubble pops per second at bubbles = 1. */
  bubbleRate: 1.4,
  /** Seconds between distant maglev pass-bys at maglev = 1. */
  maglevEvery: [16, 30],
  smoothing: 0.25,
} as const;

export const MAGLEV = {
  seconds: 4.2,
  baseHz: 62,
  doppler: 1.18,
  noiseHz: 900,
  gain: 0.26,
} as const;

export const FLATTENER_HUM = {
  tones: [55, 82.5, 110],
  cutoff: 420,
  gain: 0.22,
  huntingGain: 0.42,
  wobbleHz: 2.2,
  huntingWobbleHz: 6.5,
  wobbleDepth: 0.35,
  smoothing: 0.2,
  /** On dispose: fade out over smoothing * fadeScale, stop after smoothing * stopScale. */
  fadeScale: 0.5,
  stopScale: 3,
} as const;

/** Maps `sound/play` soundIds from level data onto synth sounds. */
export const SOUND_ALIASES = {
  bubble: 'bubble-pop',
  chime: 'glass-chime',
  maglev: 'maglev-pass',
  restore: 'restore-bloom',
} as const satisfies Record<string, SfxId>;
