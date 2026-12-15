import type { CreditsSection } from './credits.types';

export const CREDITS_SECTIONS: readonly CreditsSection[] = [
  { heading: 'GLOSS', lines: ['A movement game about speed, shine and one very long afternoon.'] },
  { heading: 'Starring', lines: ['Wren Sato, played by you', 'Pip, played by a glass dolphin who means well'] },
  { heading: 'Halcyon Bay', lines: ['Lagoon Key', 'Aquarium Plaza', 'Skyrail Heights', 'Greenhouse Arcology', 'Media District', 'The Cloud'] },
  { heading: 'Built with', lines: ['three.js (MIT)', 'zod (MIT)', '@unsurf/cs-movement (Apache-2.0)'] },
  { heading: 'Type', lines: ['Open Sans, SIL Open Font License 1.1', 'Inter, SIL Open Font License 1.1'] },
  { heading: 'Gloss applied by', lines: ['Everyone who ever made a button look like a sweet'] },
  { heading: 'Special thanks', lines: ['Bubbles', 'Lens flares, all eleven of them', 'You, for allowing changes to your afternoon'] },
];

/** The Update ending: the same roll, flattened. */
export const FLAT_CREDITS_SECTIONS: readonly CreditsSection[] = [
  { heading: 'gloss', lines: ['a game.'] },
  { heading: 'starring', lines: ['wren sato', 'pip (deprecated)'] },
  { heading: 'halcyon bay', lines: ['all districts have been simplified.'] },
  { heading: 'built with', lines: ['three.js', 'zod', '@unsurf/cs-movement'] },
  { heading: 'type', lines: ['inter. one weight. one size.'] },
  { heading: 'thank you', lines: ['your afternoon has been updated.'] },
];

export const CREDITS_STRINGS = {
  title: 'Credits',
  close: 'Close',
  flatTitle: 'credits in helvetica*',
  flatFootnote: '*inter.',
  rollMs: 32000,
} as const;
