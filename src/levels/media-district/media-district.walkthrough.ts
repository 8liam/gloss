import type { WalkthroughInput } from '../../lib/contracts';
import { MD_LEG_SECONDS as S, MD_SETTLE_WAIT, MD_TALK_WAIT } from './media-district.config';

type LegInput = WalkthroughInput['legs'][number];
type HintInput = NonNullable<LegInput['hints']>[number];

const talk = (entityId: string): NonNullable<LegInput['then']> => [
  { kind: 'interact', entityId },
  { kind: 'wait', seconds: MD_TALK_WAIT },
];

/**
 * Hints for the clock-tower climb when its first point sits at spline index `i`.
 * No leg puts a hint at index 0: Autopilot.resync marks hints behind the player as fired, so they never apply.
 */
const clockClimb = (i: number): HintInput[] => [
  { at: i, action: 'release-jump' },
  { at: i + 3, action: 'hold-jump' },
];

/** Release jump at spline index `i`, so a leg that ends at an NPC arrives at run speed and stops there. */
const arrive = (i: number): HintInput => ({ at: i, action: 'release-jump' });

/** Hints for the sticky-block crouch-jump and the uplink ladder: release, crouch-jump, hop, release, hop. */
const uplinkClimb = (release: number, crouch: number): HintInput[] => [
  { at: release, action: 'release-jump' },
  { at: crouch, action: 'crouch-jump' },
  { at: crouch + 1, action: 'hold-jump' },
  { at: crouch + 2, action: 'release-jump' },
  { at: crouch + 4, action: 'hold-jump' },
];

/**
 * Story-order playthrough of the Media District. Main legs: arrive, meet
 * Plain, meet Dash, repaint the Low Feed past 60%, reach the uplink.
 * Side legs run as one tour from the uplink back to the uplink, so the
 * `exit-lagoon-key` spline starts in the same place with or without them.
 * Legs never leave the area; the playthrough driver walks the exit spline.
 */
export const walkthrough: WalkthroughInput = {
  area: 'media-district',
  legs: [
    { id: 'arrival', splineId: 'wt-arrival', maxSeconds: S.short, then: talk('npc-plain') },
    { id: 'meet-dash', splineId: 'wt-meet-dash', maxSeconds: S.short, then: talk('npc-dash-media') },
    {
      id: 'repaint',
      splineId: 'wt-repaint',
      maxSeconds: S.long,
      // Run the two U-turns of the Low Feed sweep, hop the lanes.
      hints: [
        { at: 8, action: 'release-jump' },
        { at: 10, action: 'hold-jump' },
        { at: 11, action: 'release-jump' },
        { at: 13, action: 'hold-jump' },
      ],
    },
    { id: 'uplink', splineId: 'wt-uplink', maxSeconds: S.medium, hints: uplinkClimb(1, 2) },

    // Side tour.
    { id: 'slideshow', splineId: 'wt-slideshow', maxSeconds: S.medium, optional: true, hints: [{ at: 1, action: 'release-jump' }] },
    { id: 'newsroom-drop', splineId: 'wt-newsroom-drop', maxSeconds: S.medium, optional: true, hints: [arrive(4)], then: talk('npc-mika-media') },
    // Stop hopping once on the island, so Wren runs over Captain instead of hopping over him.
    { id: 'captain-gap', splineId: 'wt-captain-gap', maxSeconds: S.medium, optional: true, hints: [{ at: 3, action: 'release-jump' }] },
    {
      id: 'captain-return',
      splineId: 'wt-captain-return',
      maxSeconds: S.long,
      optional: true,
      hints: [
        { at: 2, action: 'release-jump' },
        { at: 5, action: 'hold-jump' },
        arrive(7),
      ],
      then: talk('npc-mika-media'),
    },
    { id: 'to-billboard-fan', splineId: 'wt-to-billboard-fan', maxSeconds: S.long, optional: true, hints: [...clockClimb(1), arrive(5)], then: talk('npc-billboard-fan') },
    {
      id: 'media-dusk',
      splineId: 'wt-media-dusk',
      maxSeconds: S.medium,
      optional: true,
      hints: [
        { at: 1, action: 'release-jump' },
        { at: 3, action: 'hold-jump' },
      ],
      // Land and stop on the ledge, so the drop to the Low Feed starts from rest and doesn't carry past the street's north edge.
      then: [{ kind: 'wait', seconds: MD_SETTLE_WAIT }],
    },
    { id: 'to-mika-billboard', splineId: 'wt-to-mika-billboard', maxSeconds: S.long, optional: true, hints: [...clockClimb(3), arrive(10)], then: talk('npc-mika-billboard') },
    { id: 'angelfish', splineId: 'wt-angelfish', maxSeconds: S.medium, optional: true },
    { id: 'to-dash', splineId: 'wt-to-dash', maxSeconds: S.long, optional: true, hints: [...clockClimb(3), arrive(8)], then: talk('npc-dash-media') },
    { id: 'headline-loop', splineId: 'wt-headline-loop', maxSeconds: S.medium, optional: true },
    { id: 'to-anchor', splineId: 'wt-to-anchor', maxSeconds: S.short, optional: true, hints: [arrive(2)], then: talk('npc-anchor') },
    { id: 'breaking-news', splineId: 'wt-breaking-news', maxSeconds: S.medium, optional: true },
    {
      id: 'studio-to-uplink',
      splineId: 'wt-studio-to-uplink',
      maxSeconds: S.long,
      optional: true,
      hints: [
        { at: 1, action: 'release-jump' },
        { at: 5, action: 'hold-jump' },
        { at: 6, action: 'release-jump' },
        { at: 7, action: 'hold-jump' },
        ...uplinkClimb(9, 10),
      ],
    },

  ],
};
