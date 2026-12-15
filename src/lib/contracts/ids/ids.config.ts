/** Stable ids shared by every module. Add here, never inline. */

export const AREA_IDS = [
  'lagoon-key',
  'aquarium-plaza',
  'skyrail-heights',
  'greenhouse-arcology',
  'media-district',
  'the-cloud',
] as const;
export type AreaId = (typeof AREA_IDS)[number];

/** The hub. Every chapter returns here. */
export const HUB_AREA_ID = 'lagoon-key' satisfies AreaId;

export const CHARACTER_IDS = ['wren', 'pip', 'plain', 'ada', 'dash', 'mika', 'citizen'] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export const ENDING_IDS = ['archive', 'update', 'fork'] as const;
export type EndingId = (typeof ENDING_IDS)[number];

/** The movement skill a task teaches or tests. Every side task names one. */
export const SKILL_IDS = ['run', 'bhop', 'air-strafe', 'surf', 'crouch-jump', 'ladder', 'route', 'speed'] as const;
export type SkillId = (typeof SKILL_IDS)[number];

/** Render material families. Each maps to a style-guide material and a flat counterpart. */
export const MATERIAL_IDS = [
  'glass',
  'glossy-plastic',
  'chrome',
  'water',
  'grass',
  'sand',
  'tile',
  'concrete',
  'foliage',
  'metal',
  'cloud',
  'screen',
  'rubber',
  'wood',
] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];

export const SKY_PRESET_IDS = ['noon-bay', 'golden-hour', 'greenhouse-mist', 'media-dusk', 'cloud-interior'] as const;
export type SkyPresetId = (typeof SKY_PRESET_IDS)[number];

export const COLLECTIBLE_KINDS = ['fish', 'gadget', 'wallpaper'] as const;
export type CollectibleKind = (typeof COLLECTIBLE_KINDS)[number];

/** Every id in data files is kebab-case. */
export const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
