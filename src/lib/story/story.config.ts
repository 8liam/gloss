import type { AreaId } from '../contracts';

/** Situations the HUD asks Pip to comment on. */
export const PIP_SITUATIONS = ['falling', 'stopped', 'high-speed', 'strike', 'minimize-clicked', 'idle'] as const;

/** Per-objective progress lives in save flags as `${prefix}${questId}:${index}`. */
export const QUEST_PROGRESS_FLAG_PREFIX = 'q:';

/** `interact` and `trigger/entered` event strings the runtime understands. */
export const TALK_EVENT_PREFIX = 'talk:';
export const QUEST_EVENT_PREFIX = 'quest:';

/** Set once a dialogue has played: `${prefix}${dialogueId}`. Talk triggers only replay it while it is a current objective. */
export const TALK_SEEN_FLAG_PREFIX = 'talk-seen:';

/** The one choice that decides the ending. */
export const FINAL_CHOICE_ID = 'final-choice';
/** Set when the final choice is made; the Fork rule requires it. */
export const FINAL_CHOICE_FLAG = 'final-choice-made';

/** Dialogue played after each ending, by ending id. */
export const EPILOGUE_DIALOGUE_PREFIX = 'epilogue-';

export const DEFAULT_STORY_SEED = 0x6c055;

/** FNV-1a 32-bit hash, mixes the story seed with a pick key so each key gets its own rng stream. */
export const FNV_OFFSET_BASIS = 0x811c9dc5;
export const FNV_PRIME = 0x01000193;

/** Mulberry32 constants: state increment, the three xorshift amounts and the odd multiplier mask. */
export const MULBERRY_INCREMENT = 0x6d2b79f5;
export const MULBERRY_SHIFT_FIRST = 15;
export const MULBERRY_SHIFT_SECOND = 7;
export const MULBERRY_SHIFT_FINAL = 14;
export const MULBERRY_MIX_MASK = 61;
/** 2^32: maps an unsigned 32-bit int to [0, 1). */
export const UINT32_RANGE = 4294967296;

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
