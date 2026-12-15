export const FRAME_GRAPH_CONFIG = {
  width: 240,
  height: 72,
  /** Samples kept (one per frame). */
  samples: 240,
  /** Milliseconds mapped to the full graph height. */
  maxMs: 40,
  /** Budget lines, ms. */
  budgets: [16.7, 33.3],
  background: 'rgba(8, 40, 64, 0.55)',
  line: '#7ff3ff',
  budget: 'rgba(255, 255, 255, 0.35)',
  text: '#ffffff',
  font: '11px ui-monospace, monospace',
  zIndex: '50',
} as const;

export const FLY_CAMERA_CONFIG = {
  /** Metres per second. */
  speed: 14,
  slowMultiplier: 0.25,
  toggleKey: 'KeyF',
} as const;
