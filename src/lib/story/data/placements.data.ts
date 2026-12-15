import type { DialogueTriggerInput, NpcPlacementInput } from '../story-data.schema';

/**
 * NPCs each level must place. Interacting with one that has a dialogueId
 * emits `interact` with event `talk:<dialogueId>`. One with offersQuestId
 * emits `quest:<offersQuestId>` instead while that quest is available.
 * Pip-given quests have no NPC; they start on their first objective.
 */
export const NPC_DATA = [
  { area: 'lagoon-key', entityId: 'npc-ada', characterId: 'ada', dialogueId: 'ada-wake-up', offersQuestId: 'lk-orb-ferry' },
  { area: 'lagoon-key', entityId: 'npc-ada-lamp-room', characterId: 'ada', dialogueId: 'ada-hub-idle', offersQuestId: 'lk-turbine-relaunch' },
  { area: 'lagoon-key', entityId: 'npc-kite-owner', characterId: 'citizen', dialogueId: 'lk-kite-owner', ambientId: 'lk-citizens', offersQuestId: 'lk-kite-chase' },
  { area: 'lagoon-key', entityId: 'npc-pier-regular', characterId: 'citizen', ambientId: 'lk-citizens' },
  { area: 'lagoon-key', entityId: 'npc-ada-boardwalk', characterId: 'ada', offersQuestId: 'lk-water-filters' },
  { area: 'lagoon-key', entityId: 'npc-dash-dunes', characterId: 'dash', offersQuestId: 'lk-trial-dune-loop' },
  { area: 'lagoon-key', entityId: 'npc-mika-tank', characterId: 'mika', dialogueId: 'mika-shop-idle', offersQuestId: 'fish-glass-guppy' },
  { area: 'aquarium-plaza', entityId: 'npc-plain-billboard', characterId: 'plain', dialogueId: 'plain-first-contact' },
  { area: 'aquarium-plaza', entityId: 'npc-mika', characterId: 'mika', dialogueId: 'mika-meet', offersQuestId: 'fish-chrome-clownfish' },
  { area: 'aquarium-plaza', entityId: 'npc-mika-bench', characterId: 'mika', offersQuestId: 'fish-bevel-tetra' },
  { area: 'aquarium-plaza', entityId: 'npc-dash-plaza', characterId: 'dash', dialogueId: 'dash-race-chat-1', offersQuestId: 'ap-trial-tank-ring' },
  { area: 'aquarium-plaza', entityId: 'npc-lunch-crowd', characterId: 'citizen', ambientId: 'ap-citizens', offersQuestId: 'ap-kiosk-refill' },
  { area: 'aquarium-plaza', entityId: 'npc-fountain-kid', characterId: 'citizen', ambientId: 'ap-citizens' },
  { area: 'skyrail-heights', entityId: 'npc-plain-screen', characterId: 'plain', dialogueId: 'plain-skyrail-broadcast' },
  { area: 'skyrail-heights', entityId: 'npc-dash-skyrail', characterId: 'dash', dialogueId: 'dash-taunt-skyrail', offersQuestId: 'sh-trial-maglev-sprint' },
  { area: 'skyrail-heights', entityId: 'npc-ada-antenna', characterId: 'ada', offersQuestId: 'sh-antenna-boost' },
  { area: 'skyrail-heights', entityId: 'npc-mika-koi', characterId: 'mika', offersQuestId: 'fish-gradient-koi' },
  { area: 'skyrail-heights', entityId: 'npc-commuter', characterId: 'citizen', ambientId: 'sh-citizens', offersQuestId: 'sh-rooftop-relay' },
  { area: 'skyrail-heights', entityId: 'npc-tomato-grower', characterId: 'citizen', ambientId: 'sh-citizens', offersQuestId: 'sh-wallpaper-turbine-sunset' },
  { area: 'greenhouse-arcology', entityId: 'npc-dash-greenhouse', characterId: 'dash', dialogueId: 'dash-defects', offersQuestId: 'ga-trial-vine-climb' },
  { area: 'greenhouse-arcology', entityId: 'npc-mika-greenhouse', characterId: 'mika', offersQuestId: 'fish-dropshadow-pufferfish' },
  { area: 'greenhouse-arcology', entityId: 'npc-mika-tower', characterId: 'mika', offersQuestId: 'fish-reflection-axolotl' },
  { area: 'greenhouse-arcology', entityId: 'npc-gardener', characterId: 'citizen', dialogueId: 'ga-gardener', ambientId: 'ga-citizens', offersQuestId: 'ga-wallpaper-dew-leaf' },
  { area: 'greenhouse-arcology', entityId: 'npc-mist-tender', characterId: 'citizen', ambientId: 'ga-citizens', offersQuestId: 'ga-seed-vault' },
  { area: 'media-district', entityId: 'npc-plain', characterId: 'plain', dialogueId: 'plain-face-to-face' },
  { area: 'media-district', entityId: 'npc-dash-media', characterId: 'dash', dialogueId: 'dash-returns', offersQuestId: 'md-trial-headline' },
  { area: 'media-district', entityId: 'npc-mika-media', characterId: 'mika', dialogueId: 'mika-captain', offersQuestId: 'fish-captain' },
  { area: 'media-district', entityId: 'npc-mika-billboard', characterId: 'mika', offersQuestId: 'fish-lens-flare-angelfish' },
  { area: 'media-district', entityId: 'npc-anchor', characterId: 'citizen', ambientId: 'md-citizens', offersQuestId: 'md-breaking-news' },
  { area: 'media-district', entityId: 'npc-billboard-fan', characterId: 'citizen', ambientId: 'md-citizens', offersQuestId: 'md-wallpaper-media-dusk' },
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
