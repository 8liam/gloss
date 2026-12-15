/** Cell values the level's `initial` state starts with. */
export const GLOSS_INITIAL_VALUES = { glossy: 1, flat: 0 } as const;

/** Value outside the field bounds. Glossy, so unmapped geometry never looks broken. */
export const GLOSS_OUTSIDE_VALUE = 1;

/** Byte scale for the R8 texture. */
export const GLOSS_BYTE_MAX = 255;
