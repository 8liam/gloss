import { FOV_MAX, FOV_MIN } from '../../lib/contracts';

/** Editable rows, in order. Physics rows follow, locked. */
export const SETTINGS_ROW_IDS = ['turnRate', 'invertPitch', 'fov', 'renderScale', 'reducedMotion', 'mouseSteer', 'bell'] as const;

export const SETTINGS_LABELS = {
  turnRate: 'Turn rate (deg/s)',
  invertPitch: 'Invert pitch',
  fov: 'Field of view',
  renderScale: 'Render scale',
  reducedMotion: 'Reduced motion',
  mouseSteer: 'Mouse steers yaw',
  bell: 'Terminal bell',
} as const;

export const SETTINGS_TEXT = {
  title: 'Settings',
  physics: 'Physics (locked)',
  on: 'On',
  off: 'Off',
  lock: 'locked',
  hint: 'Up/Down row  Left/Right change  Esc back',
  mouseNote: 'Mouse steering takes the mouse from text selection.',
} as const;

export const FOV_STEP = 5;
export const FOV_RANGE = { min: FOV_MIN, max: FOV_MAX } as const;

export const SETTINGS_LAYOUT = { columns: 60, labelColumns: 26 } as const;
