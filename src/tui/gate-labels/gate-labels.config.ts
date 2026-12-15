/** Gate labels over area exits. Distances in Source units. */
export const GATE_LABELS = {
  /** Labels farther than this are not drawn. */
  maxDistance: 9000,
  /** How far above the exit trigger's top the label sits. */
  lift: 140,
  /** Rows a label may move up to clear a nearer label. */
  maxShift: 6,
  open: '{area}',
  locked: '{area} [locked]',
} as const;
