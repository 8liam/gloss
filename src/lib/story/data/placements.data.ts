import type { DialogueTriggerInput, NpcPlacementInput } from '../story-data.schema';

/**
 * NPCs each level must place. Interacting with one that has a dialogueId
 * emits `interact` with event `talk:<dialogueId>`.
 */
export const NPC_DATA = [
  { area: 'lagoon-key', entityId: 'npc-ada', characterId: 'ada', dialogueId: 'ada-wake-up' },
  { area: 'lagoon-key', entityId: 'npc-ada-lamp-room', characterId: 'ada', dialogueId: 'ada-hub-idle' },
  { area: 'lagoon-key', entityId: 'npc-kite-owner', characterId: 'citizen', dialogueId: 'lk-kite-owner', ambientId: 'lk-citizens' },
  { area: 'lagoon-key', entityId: 'npc-pier-regular', characterId: 'citizen', ambientId: 'lk-citizens' },
  { area: 'lagoon-key', entityId: 'npc-mika-tank', characterId: 'mika', dialogueId: 'mika-shop-idle' },
  { area: 'aquarium-plaza', entityId: 'npc-plain-billboard', characterId: 'plain', dialogueId: 'plain-first-contact' },
  { area: 'aquarium-plaza', entityId: 'npc-mika', characterId: 'mika', dialogueId: 'mika-meet' },
  { area: 'aquarium-plaza', entityId: 'npc-dash-plaza', characterId: 'dash', dialogueId: 'dash-race-chat-1' },
  { area: 'aquarium-plaza', entityId: 'npc-lunch-crowd', characterId: 'citizen', ambientId: 'ap-citizens' },
  { area: 'aquarium-plaza', entityId: 'npc-fountain-kid', characterId: 'citizen', ambientId: 'ap-citizens' },
  { area: 'skyrail-heights', entityId: 'npc-plain-screen', characterId: 'plain', dialogueId: 'plain-skyrail-broadcast' },
  { area: 'skyrail-heights', entityId: 'npc-dash-skyrail', characterId: 'dash', dialogueId: 'dash-taunt-skyrail' },
  { area: 'skyrail-heights', entityId: 'npc-commuter', characterId: 'citizen', ambientId: 'sh-citizens' },
  { area: 'skyrail-heights', entityId: 'npc-tomato-grower', characterId: 'citizen', ambientId: 'sh-citizens' },
  { area: 'greenhouse-arcology', entityId: 'npc-dash-greenhouse', characterId: 'dash', dialogueId: 'dash-defects' },
  { area: 'greenhouse-arcology', entityId: 'npc-gardener', characterId: 'citizen', dialogueId: 'ga-gardener', ambientId: 'ga-citizens' },
  { area: 'greenhouse-arcology', entityId: 'npc-mist-tender', characterId: 'citizen', ambientId: 'ga-citizens' },
  { area: 'media-district', entityId: 'npc-plain', characterId: 'plain', dialogueId: 'plain-face-to-face' },
  { area: 'media-district', entityId: 'npc-dash-media', characterId: 'dash', dialogueId: 'dash-returns' },
  { area: 'media-district', entityId: 'npc-mika-media', characterId: 'mika', dialogueId: 'mika-captain' },
  { area: 'media-district', entityId: 'npc-anchor', characterId: 'citizen', ambientId: 'md-citizens' },
  { area: 'media-district', entityId: 'npc-billboard-fan', characterId: 'citizen', ambientId: 'md-citizens' },
  { area: 'the-cloud', entityId: 'npc-council-ada', characterId: 'ada', dialogueId: 'final-council' },
  { area: 'the-cloud', entityId: 'npc-council-plain', characterId: 'plain', dialogueId: 'final-council' },
  { area: 'the-cloud', entityId: 'npc-echo', characterId: 'citizen', ambientId: 'tc-echoes' },
] as const satisfies readonly NpcPlacementInput[];

/** 'event' triggers that start a dialogue. The trigger's `event` field is `talk:<dialogueId>`. */
export const DIALOGUE_TRIGGER_DATA = [
  { area: 'lagoon-key', triggerId: 'lk-lighthouse-door', dialogueId: 'ada-clarity-news' },
  { area: 'greenhouse-arcology', triggerId: 'ga-canopy-radio', dialogueId: 'ada-deprecation-list' },
  { area: 'the-cloud', triggerId: 'tc-server-hall', dialogueId: 'pip-confession' },
] as const satisfies readonly DialogueTriggerInput[];
