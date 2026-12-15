import type { EndingRuleInput } from '../../contracts';
import type { EndingPresentationInput } from '../story-data.schema';
import { FINAL_CHOICE_FLAG, FINAL_CHOICE_ID, MAX_RESTORED_PERCENT } from '../story.config';
import { FISH_DATA } from './collectibles.data';

/** Fork outranks the others: a completionist gets it with either final option. */
const FORK_PRIORITY = 10;
const CHOICE_PRIORITY = 1;

export const ENDING_RULE_DATA = [
  {
    ending: 'archive',
    choice: { choiceId: FINAL_CHOICE_ID, choiceValue: 'archive' },
    priority: CHOICE_PRIORITY,
  },
  {
    ending: 'update',
    choice: { choiceId: FINAL_CHOICE_ID, choiceValue: 'update' },
    priority: CHOICE_PRIORITY,
  },
  {
    ending: 'fork',
    requiresFlags: [FINAL_CHOICE_FLAG],
    requiresAllAreasRestored: MAX_RESTORED_PERCENT,
    requiresFishIds: FISH_DATA.map((fish) => fish.id),
    priority: FORK_PRIORITY,
  },
] as const satisfies readonly EndingRuleInput[];

export const ENDING_PRESENTATION_DATA = [
  {
    ending: 'archive',
    title: 'Archive',
    summary:
      'The city is copied into the lighthouse servers. Glossy forever, offline forever. Nobody new ever arrives. The sky stays exactly that blue.',
    creditsStyle: 'Glossy credits over the halcyon-default wallpaper, scrolling slower each loop until they stop on a reflection.',
  },
  {
    ending: 'update',
    title: 'Update',
    summary: 'Clarity finishes. Every tram is on time, every light stays on, and nobody remembers the fish.',
    creditsStyle:
      'Flat credits: #F2F2F2 background, black text in a plain neo-grotesque system sans. No gradients. One credit reads "Gloss (deprecated)".',
  },
  {
    ending: 'fork',
    title: 'Fork',
    summary:
      'Pip and Plain merge the two styles: shine where it helps you find your way, flat where you need to read. Warm, fast, readable. The fish stay.',
    creditsStyle: 'Credits in both styles side by side, merging line by line into one. Rescued fish swim behind the text.',
  },
] as const satisfies readonly EndingPresentationInput[];
