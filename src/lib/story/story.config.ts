import type { AreaId } from '../contracts';

/** Situations the HUD asks Pip to comment on. */
export const PIP_SITUATIONS = ['falling', 'stopped', 'high-speed', 'strike', 'minimize-clicked', 'idle'] as const;

/** Per-objective progress lives in save flags as `${prefix}${questId}:${index}`. */
export const QUEST_PROGRESS_FLAG_PREFIX = 'q:';

/** `interact` and `trigger/entered` event strings the runtime understands. */
export const TALK_EVENT_PREFIX = 'talk:';
export const QUEST_EVENT_PREFIX = 'quest:';

/** The one choice that decides the ending. */
export const FINAL_CHOICE_ID = 'final-choice';
/** Set when the final choice is made; the Fork rule requires it. */
export const FINAL_CHOICE_FLAG = 'final-choice-made';

/** Dialogue played after each ending, by ending id. */
export const EPILOGUE_DIALOGUE_PREFIX = 'epilogue-';

export const DEFAULT_STORY_SEED = 0x6c055;

/** Lagoon Key is never flattened; it starts fully restored. */
export const HUB_STARTING_RESTORED_PERCENT = 100;
export const MAX_RESTORED_PERCENT = 100;
export const MIN_RESTORED_PERCENT = 0;

/** Short area prefixes used in trigger, delivery and route ids so they stay globally unique. */
export const AREA_ID_PREFIX = {
  'lagoon-key': 'lk',
  'aquarium-plaza': 'ap',
  'skyrail-heights': 'sh',
  'greenhouse-arcology': 'ga',
  'media-district': 'md',
  'the-cloud': 'tc',
} as const satisfies Record<AreaId, string>;

/** Words that must never appear in Wren's own lines. */
export const GENDERED_WORDS = [
  'he',
  'she',
  'him',
  'her',
  'his',
  'hers',
  'himself',
  'herself',
  'man',
  'woman',
  'boy',
  'girl',
  'guy',
  'gal',
  'sir',
  "ma'am",
  'madam',
  'lady',
  'dude',
  'bro',
  'sis',
  'son',
  'daughter',
] as const;

/** Third-person pronouns banned from any sentence that names Wren. */
export const WREN_BANNED_PRONOUNS = [
  'he',
  'she',
  'him',
  'her',
  'his',
  'hers',
  'himself',
  'herself',
  'they',
  'them',
  'their',
  'theirs',
  'themself',
  'themselves',
] as const;

export const WREN_NAME = 'Wren';

/** Real products, fonts and games the parody must never name. Checked by tests over all story text. */
export const BANNED_REFERENCES = [
  'Helvetica',
  'Frutiger',
  'Arial',
  'Segoe',
  'Windows',
  'Vista',
  'Clippy',
  'Microsoft',
  'Apple',
  "Mirror's Edge",
  'Faith Connors',
] as const;
