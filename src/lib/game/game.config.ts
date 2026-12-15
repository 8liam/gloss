/** Session glue tuning. Distances in Source units. */

/** What the session is showing: normal play, or the ending (credits, epilogue). */
export const SESSION_STATES = ['playing', 'ending'] as const;

/** Why the session asked its SaveSink to write. */
export const AUTOSAVE_REASONS = ['checkpoint', 'quest', 'area', 'ending', 'boot'] as const;

/** When several autosave reasons land in one call, the highest wins. */
export const AUTOSAVE_PRIORITY = { ending: 4, area: 3, quest: 2, checkpoint: 1, boot: 0 } as const satisfies Record<
  (typeof AUTOSAVE_REASONS)[number],
  number
>;

/** An area's restoredPercent is clamped to this. Fork needs every area at it. */
export const MAX_RESTORED_PERCENT = 100;

/** NPC talk range, measured from the player's feet to the NPC's feet. */
export const NPC_TALK = {
  /** Horizontal reach. */
  radius: 96,
  /** Vertical reach either way, so an NPC on the floor above does not answer. */
  height: 96,
} as const;

/** While a dialogue is open, movement and interact input are dropped. Look input still applies. */
export const DIALOGUE_BLOCKS_MOVEMENT = true;
