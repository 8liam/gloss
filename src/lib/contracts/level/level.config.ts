/** Current level file format. Bump on breaking schema changes. */
export const LEVEL_FORMAT_VERSION = 1;

/** Gloss-field grid limits (cells per side). */
export const GLOSS_FIELD_MIN_RESOLUTION = 16;
export const GLOSS_FIELD_MAX_RESOLUTION = 512;

export const TRIGGER_KINDS = ['kill', 'checkpoint', 'event', 'area-exit', 'water', 'flatten-zone'] as const;
export const ROUTE_KINDS = ['speedrun', 'delivery', 'time-trial', 'fast-line'] as const;
export const GLOSS_INITIAL_STATES = ['glossy', 'flat', 'mixed'] as const;
