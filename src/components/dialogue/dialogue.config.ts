import type { CharacterId } from '../../lib/contracts';
import type { SpeakerStyle } from './dialogue.types';

export const SPEAKERS = {
  wren: { name: 'Wren Sato', plate: 'aero' },
  pip: { name: 'Pip', plate: 'aqua' },
  plain: { name: 'plain', plate: 'flat' },
  ada: { name: 'Ada', plate: 'lime' },
  dash: { name: 'Dash', plate: 'violet' },
  mika: { name: 'Mika', plate: 'aqua' },
  citizen: { name: 'Citizen', plate: 'chrome' },
} as const satisfies Record<CharacterId, SpeakerStyle>;

export const DIALOGUE_CHARS_PER_SECOND = 48;
/** How long a finished line stays before the next one, plus per-character reading time. */
export const DIALOGUE_HOLD_MS = 1800;
export const DIALOGUE_READ_MS_PER_CHAR = 40;
export const DIALOGUE_LABELS = { advance: 'Next line', choices: 'Choices' } as const;
