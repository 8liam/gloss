import type { CharacterId, Dialogue } from '../../lib/contracts';

export const LAB_STRINGS = {
  title: 'GLOSS UI lab',
  screens: 'Screens',
  events: 'Events',
  log: 'Hook log',
  toggle: 'Lab panel',
} as const;

/** Query params the lab reads. */
export const LAB_PARAMS = { screen: 'screen', fast: 'fast' } as const;

export const LAB_FAST_BOOT = { stepMs: 60, holdMs: 100 } as const;

/** Fake sim driver tuning. */
export const LAB_SIM = {
  baseSpeed: 420,
  speedSwing: 260,
  speedPeriodMs: 4000,
  meterPeriodMs: 9000,
  parSeconds: 72,
  restoredPercent: 42,
} as const;

export const LAB_DIALOGUE: readonly { speaker: CharacterId; text: string }[] = [
  { speaker: 'ada', text: 'The whole east promenade went grey overnight. Can you get the shine back before the tourists notice?' },
  { speaker: 'wren', text: 'On it. Is there a fast way across the lagoon?' },
  { speaker: 'pip', text: "It looks like you're about to cross a lagoon. Would you like help with that?" },
  { speaker: 'plain', text: 'Your request has been simplified. The lagoon is now a rectangle.' },
];

/** A fake two-option choice dialogue, shaped like the story runtime's. */
export const LAB_CHOICE_DIALOGUE: Dialogue = {
  id: 'lab-choice',
  lines: [
    { speaker: 'ada', text: 'The Fork is open. Which way do we send the shine?' },
    { speaker: 'wren', text: 'Give me a second to think.' },
  ],
  choice: {
    choiceId: 'lab-fork',
    prompt: 'Where does the shine go?',
    options: [
      { value: 'archive', label: 'Back to the archive' },
      { value: 'update', label: 'Into the update' },
    ],
  },
};

export const LAB_LOG_MAX = 40;
