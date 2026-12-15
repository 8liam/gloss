export const TOAST_DURATION_MS = 4500;
export const TOAST_MAX_VISIBLE = 4;
export const TOAST_LEAVE_MS = 260;

/** What the flat districts say. Lowercase on purpose: Clarity type. */
export const FLAT_TOASTS = [
  'update available. you are the update.',
  'your experience has been simplified.',
  'gradients are deprecated.',
  'this area is now clear.',
  'shadows have been removed for your safety.',
  'please remain flat.',
  'we noticed you enjoy reflections. we fixed that.',
] as const;

export const TOAST_TITLES = {
  clarity: 'clarity',
  restored: 'Area restored',
  collectible: 'Found',
  route: 'Route finished',
  delivery: 'Delivered',
  orb: 'Orb',
} as const;
