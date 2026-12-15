import type { CharacterId } from '../../lib/contracts';

export const HUD_TEXT = {
  meterWidth: 18,
  interactTalk: '[E] Talk',
  interactUse: '[E] Use',
  cruise: 'cruise [F]',
  fps: '{x} fps',
  freeRoam: 'FREE ROAM',
  task: 'Task: {x}',
  compass: '{arrow} {label}  {m}m',
  controls: 'WASD move  Space jump  C duck  E interact  arrows/IJKL look  F cruise  Esc pause',
} as const;

/** Toast speaker labels. */
export const SPEAKER_NAMES = {
  wren: 'Wren',
  pip: 'Pip',
  plain: 'Director Plain',
  ada: 'Ada',
  dash: 'Dash',
  mika: 'Mika',
  citizen: 'Citizen',
  system: 'Halcyon OS',
} as const satisfies Record<CharacterId | 'system', string>;

/** Seconds the control hint stays up after entering an area. */
export const CONTROLS_HINT_SECONDS = 8;
