import type { MenuItem } from './menu.types';

export const TITLE_ITEMS = [
  { value: 'continue', label: 'Continue' },
  { value: 'new', label: 'New game' },
  { value: 'districts', label: 'Districts' },
  { value: 'settings', label: 'Settings' },
  { value: 'quit', label: 'Quit' },
] as const satisfies readonly MenuItem[];
export type TitleAction = (typeof TITLE_ITEMS)[number]['value'];

export const PAUSE_ITEMS = [
  { value: 'resume', label: 'Resume' },
  { value: 'settings', label: 'Settings' },
  { value: 'minimize', label: 'Minimize' },
  { value: 'title', label: 'Quit to title' },
] as const satisfies readonly MenuItem[];
export type PauseAction = (typeof PAUSE_ITEMS)[number]['value'];

export const MENU_TEXT = {
  title: 'GLOSS',
  subtitle: 'Halcyon Bay, 2008. Speed paints the world.',
  pause: 'Paused',
  hint: 'Up/Down choose  Enter select',
  pauseHint: 'Esc resumes',
} as const;

/** Panel padding in cells, and the narrowest panel. */
export const MENU_LAYOUT = { padX: 3, padY: 1, minColumns: 34 } as const;
