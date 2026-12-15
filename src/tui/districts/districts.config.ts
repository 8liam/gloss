import { DISTRICT_TEXT } from '../../lib/game/districts.config';

export const DISTRICTS_TEXT = {
  title: 'Districts',
  intro: DISTRICT_TEXT.freeRoam,
  hint: 'Up/Down choose  Enter play  Esc back',
  open: 'open',
  locked: 'story: locked',
  noTime: 'best  -',
  best: 'best {x}',
  restored: '{x}% restored',
  unlocks: 'Story unlock: finish "{x}".',
  hub: 'Story: always open.',
} as const;

/** Column widths of a row: name, restored, best time, then the story status. */
export const DISTRICTS_LAYOUT = { name: 22, restored: 15, best: 14, panelColumns: 84, padX: 3, padY: 1 } as const;
