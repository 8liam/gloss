import type { AreaId } from '../../lib/contracts';

export const AREA_NAMES = {
  'lagoon-key': 'Lagoon Key',
  'aquarium-plaza': 'Aquarium Plaza',
  'skyrail-heights': 'Skyrail Heights',
  'greenhouse-arcology': 'Greenhouse Arcology',
  'media-district': 'Media District',
  'the-cloud': 'The Cloud',
} as const satisfies Record<AreaId, string>;

export const HUD_LABELS = {
  gloss: 'Gloss',
  speed: 'u/s',
  speedName: 'Speed',
  par: 'par',
  restored: 'restored',
  carrying: 'Carrying orb',
  checkpoint: 'Checkpoint',
  route: 'Route',
  delivery: 'Delivery',
  strike: 'Strike',
  low: 'LOW',
  objective: 'Objective',
} as const;

/** Meter thresholds, 0..1. */
export const GLOSS_LEVELS = { flat: 0.05, low: 0.25, full: 0.95 } as const;
export const CHECKPOINT_FLASH_MS = 700;
export const CHECKPOINT_BADGE_MS = 1600;
