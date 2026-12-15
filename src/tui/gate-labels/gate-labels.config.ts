/** Gate labels over area exits. Distances in Source units. */
export const GATE_LABELS = {
  /** Labels farther than this are not drawn. */
  maxDistance: 5000,
  /** How far above the exit trigger's top the label sits. */
  lift: 140,
  open: '{area}',
  locked: '{area} [locked]',
} as const;
