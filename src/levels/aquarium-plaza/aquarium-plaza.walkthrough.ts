import type { WalkthroughInput } from '../../lib/contracts';
import { AP_LEG_SECONDS as T } from './aquarium-plaza.config';
import { routes } from './aquarium-plaza.paths';
import type { HintInput } from './aquarium-plaza.types';

/**
 * Authored hints of a level route, for a leg that drives that route's spline.
 * The driver resyncs at each leg start, which skips a hint on point 0; these
 * gates pass without their point-0 release-jump.
 */
function routeHints(routeId: string): HintInput[] {
  return [...(routes.find((r) => r.id === routeId)?.hints ?? [])];
}

const talk = (entityId: string): NonNullable<WalkthroughInput['legs'][number]['then']> => [
  { kind: 'interact', entityId },
  { kind: 'wait', seconds: T.talk },
];

/** Stand still for a moment to shed speed, so the next leg starts from rest. */
const settle: NonNullable<WalkthroughInput['legs'][number]['then']> = [{ kind: 'wait', seconds: T.settle }];

/**
 * Story-order playthrough of Aquarium Plaza. Required legs finish
 * `main-plaza-reboot` (arrive, hear Plain, restore 60% of the flattened
 * quarter, meet Mika) and end by the fountain. Optional legs run every
 * side quest from Mika's spot and return there. Both end where the
 * `exit-lagoon-key` spline starts, so the trip home is the same either way.
 */
export const walkthrough: WalkthroughInput = {
  area: 'aquarium-plaza',
  legs: [
    // main-plaza-reboot: reach ap-arrival, then Plain on the billboard.
    { id: 'arrival', splineId: 'wt-arrival', maxSeconds: T.short, then: talk('npc-plain-billboard') },
    // Down the tube, the V-slide and the shark-pool chain to the plaza.
    { id: 'descent', splineId: 'wt-descent', maxSeconds: T.medium },
    // Paint the flattened quarter back past 60%.
    {
      id: 'restore',
      splineId: 'wt-restore',
      maxSeconds: T.long,
      // Corners: stop hopping into each turn, hop again once round it. The last pair covers the narrow run past the lifeguard tower.
      hints: [
        ...([3, 6, 8, 10, 12, 14, 16, 19, 25] as const).map((at) => ({ at, action: 'release-jump' as const })),
        ...([2, 5, 7, 9, 11, 13, 15, 18, 21, 28] as const).map((at) => ({ at, action: 'hold-jump' as const })),
      ],
    },
    // Mika: mika-meet closes the main quest; a second word starts the clownfish rescue.
    { id: 'meet-mika', splineId: 'wt-meet-mika', maxSeconds: T.short, then: [...talk('npc-mika'), ...talk('npc-mika')] },

    // fish-chrome-clownfish: surf gate in the flattened quarter.
    { id: 'to-lifeguard-tower', splineId: 'wt-to-lifeguard', maxSeconds: T.medium, optional: true },
    { id: 'clownfish-gate', splineId: 'ap-gate-clownfish', hints: routeHints('ap-gate-clownfish'), maxSeconds: T.short, optional: true },
    // fish-bevel-tetra: crouch-jump gate at Mika's bench.
    { id: 'to-bench', splineId: 'wt-to-bench', maxSeconds: T.medium, optional: true, then: talk('npc-mika-bench') },
    { id: 'tetra-gate', splineId: 'ap-gate-tetra', hints: routeHints('ap-gate-tetra'), maxSeconds: T.short, optional: true },
    // ap-kiosk-refill: orb from the café to the kiosk.
    { id: 'to-cafe', splineId: 'wt-to-cafe', maxSeconds: T.medium, optional: true, then: talk('npc-lunch-crowd') },
    { id: 'kiosk-refill', splineId: 'ap-kiosk-refill-line', maxSeconds: T.short, optional: true },
    // ap-trial-tank-ring: Dash, the climb, then the ring.
    { id: 'to-dash', splineId: 'wt-to-dash', maxSeconds: T.short, optional: true, then: talk('npc-dash-plaza') },
    {
      id: 'ring-climb',
      splineId: 'wt-ring-climb',
      maxSeconds: T.short,
      optional: true,
      // Index 1, not 0: the driver resyncs at the leg start, which skips a hint on the first point.
      hints: [{ at: 1, action: 'release-jump' }],
    },
    { id: 'tank-ring', splineId: 'ap-tank-ring', maxSeconds: T.medium, optional: true },
    // ap-wallpaper-bubble-dawn: air-strafe round the fountain pillar.
    // Stop at the foot of the stairs: the gate is timed from a standing start.
    {
      id: 'to-diving-board',
      splineId: 'wt-to-board',
      maxSeconds: T.medium,
      optional: true,
      // Stop hopping for the last stretch, so the settle doesn't slide past the gate start.
      hints: [{ at: 5, action: 'release-jump' }],
      then: settle,
    },
    { id: 'bubble-gate', splineId: 'ap-gate-bubble', hints: routeHints('ap-gate-bubble'), maxSeconds: T.short, optional: true },
    // ap-gadget-weather: surf the roof curve onto the shark tank.
    { id: 'to-weather-tower', splineId: 'wt-to-weather', maxSeconds: T.medium, optional: true },
    { id: 'weather-gate', splineId: 'ap-gate-weather', hints: routeHints('ap-gate-weather'), maxSeconds: T.short, optional: true },
    { id: 'back-to-fountain', splineId: 'wt-back-to-fountain', maxSeconds: T.medium, optional: true },
    // Paint the quarter's grey edges so a fork run reaches 100% restore.
    {
      id: 'repaint-edges',
      splineId: 'wt-repaint-edges',
      maxSeconds: T.long,
      optional: true,
      // Stop hopping into the hairpin at the south-west corner. The other turns are chamfered and taken at speed, clear of the Flatteners.
      hints: [
        { at: 6, action: 'release-jump' },
        { at: 8, action: 'hold-jump' },
      ],
    },
    // Home to Lagoon Key is the driver's travel step, along the `exit-lagoon-key` spline to the ferry dock.
  ],
};
