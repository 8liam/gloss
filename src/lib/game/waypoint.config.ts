/** Compass arrows by 45-degree step of the turn needed: 0 is straight ahead, then counter-clockwise (left). */
export const COMPASS_ARROWS = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'] as const;

/** Source units per metre, for the compass distance. */
export const UNITS_PER_METRE = 39.37;

export const WAYPOINT_TEXT = {
  /** Label for a waypoint that is an exit to another area. `{area}` is filled in. */
  exitTo: 'To {area}',
} as const;
