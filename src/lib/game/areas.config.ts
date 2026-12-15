import type { AreaId } from '../contracts';

/** Display name per area. UI layers re-export this; lib code reads it from here. */
export const AREA_NAMES = {
  'lagoon-key': 'Lagoon Key',
  'aquarium-plaza': 'Aquarium Plaza',
  'skyrail-heights': 'Skyrail Heights',
  'greenhouse-arcology': 'Greenhouse Arcology',
  'media-district': 'Media District',
  'the-cloud': 'The Cloud',
} as const satisfies Record<AreaId, string>;
