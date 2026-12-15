import type { BootStringsInput } from '../story-data.schema';

/** Boot screen, consent prompt and pause menu labels. */
export const BOOT_DATA = {
  loading: [
    'Applying gloss 37%',
    'Hydrating icons',
    'Rendering dolphins',
    'Inflating bubbles to recommended pressure',
    'Polishing the sky (1 of 1 skies)',
    'Calibrating reflections of reflections',
    'Teaching fish to swim in front of text',
    'Adding a 4px drop shadow to the horizon',
    'Checking the Cloud for clouds',
    'Locating your afternoon',
    'Applying gloss 99%',
    'Applying gloss 99%',
    'Applying gloss 99%',
    'Applying gloss 100%. Sorry about the last three.',
  ],
  consent: {
    title: 'GLOSS',
    body: 'Do you want to allow GLOSS to make changes to your afternoon?',
    buttons: ['Allow', 'Allow'],
  },
  pauseMenu: ['Resume', 'Settings', 'Photo mode', 'Minimize', 'Quit to desktop'],
} as const satisfies BootStringsInput;
