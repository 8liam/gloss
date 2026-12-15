import type { WalkthroughInput } from '../../lib/contracts';
import { LAGOON_LEG_SECONDS as S } from './lagoon-key.config';
import { wtSplineId } from './lagoon-key.splines';

/**
 * Story-order playthrough of Lagoon Key. The first three legs finish
 * `main-first-sync`; then come island tasks, the clock gadget and the
 * chapter 1 guppy rescue, all optional; the last leg (required) runs back to
 * the dock gate, where the `exit-<area>` splines start.
 */
export const walkthrough: WalkthroughInput = {
  area: 'lagoon-key',
  legs: [
    // main-first-sync: Ada wakes Wren, dock gate, first orb, Clarity news at the door.
    { id: 'wake-up', splineId: wtSplineId('wake'), maxSeconds: S.medium, then: [{ kind: 'interact', entityId: 'npc-ada' }, { kind: 'wait', seconds: 1 }] },
    {
      id: 'to-dock-gate',
      splineId: wtSplineId('toDock'),
      maxSeconds: S.long,
      hints: [
        { at: 1, action: 'release-jump' },
        { at: 2, action: 'jump' },
        { at: 3, action: 'jump' },
        { at: 4, action: 'hold-jump' },
        { at: 6, action: 'release-jump' },
      ],
    },
    { id: 'first-orb', splineId: wtSplineId('firstOrb'), maxSeconds: S.long, hints: [{ at: 2, action: 'release-jump' }], then: [{ kind: 'wait', seconds: 2 }] },

    // lk-gadget-confident-clock, then Ada in the lamp room offers lk-turbine-relaunch.
    {
      id: 'lamp-room',
      splineId: wtSplineId('lampRoom'),
      maxSeconds: S.medium,
      optional: true,
      hints: [{ at: 1, action: 'release-jump' }],
      then: [{ kind: 'interact', entityId: 'npc-ada-lamp-room' }, { kind: 'wait', seconds: 1 }],
    },
    // lk-turbine-relaunch: three ladders.
    { id: 'to-ridge', splineId: wtSplineId('toRidge'), maxSeconds: S.long, optional: true, hints: [{ at: 4, action: 'release-jump' }] },
    { id: 'turbine-1', splineId: wtSplineId('turbine1'), maxSeconds: S.medium, optional: true, hints: [{ at: 1, action: 'release-jump' }], then: [{ kind: 'wait', seconds: 1 }] },
    { id: 'turbine-2', splineId: wtSplineId('turbine2'), maxSeconds: S.medium, optional: true, hints: [{ at: 1, action: 'release-jump' }], then: [{ kind: 'wait', seconds: 1 }] },
    { id: 'turbine-3', splineId: wtSplineId('turbine3'), maxSeconds: S.medium, optional: true, hints: [{ at: 1, action: 'release-jump' }], then: [{ kind: 'wait', seconds: 1 }] },

    // lk-water-filters: Ada on the boardwalk, then three crouch-jumps.
    {
      id: 'to-filters',
      splineId: wtSplineId('toFilters'),
      maxSeconds: S.long,
      optional: true,
      hints: [{ at: 5, action: 'release-jump' }],
      then: [{ kind: 'interact', entityId: 'npc-ada-boardwalk' }, { kind: 'wait', seconds: 1 }],
    },
    ...(['filter1', 'filter2', 'filter3'] as const).map((key, i) => ({
      id: `filter-${i + 1}`,
      splineId: wtSplineId(key),
      maxSeconds: S.short,
      optional: true,
      hints: [
        { at: 1, action: 'release-jump' as const },
        { at: i === 0 ? 3 : 4, action: 'crouch-jump' as const },
      ],
      then: [{ kind: 'wait' as const, seconds: 0.5 }],
    })),

    // lk-kite-chase: hop through the crest triggers.
    {
      id: 'to-kite-owner',
      splineId: wtSplineId('toKite'),
      maxSeconds: S.medium,
      optional: true,
      hints: [{ at: 1, action: 'release-jump' }],
      then: [{ kind: 'interact', entityId: 'npc-kite-owner' }, { kind: 'wait', seconds: 1 }],
    },
    { id: 'kite-chase', splineId: wtSplineId('kite'), maxSeconds: S.short, optional: true, then: [{ kind: 'wait', seconds: 1 }] },

    // lk-trial-dune-loop: Dash's loop.
    {
      id: 'to-dash',
      splineId: wtSplineId('toDash'),
      maxSeconds: S.medium,
      optional: true,
      hints: [{ at: 1, action: 'release-jump' }],
      then: [{ kind: 'interact', entityId: 'npc-dash-dunes' }, { kind: 'wait', seconds: 1 }],
    },
    { id: 'dune-loop', splineId: wtSplineId('duneLoop'), maxSeconds: S.long, optional: true, hints: [{ at: 15, action: 'release-jump' }] },

    // lk-orb-ferry: Ada at the hut, north pier first, then south.
    {
      id: 'to-hut',
      splineId: wtSplineId('toHut'),
      maxSeconds: S.medium,
      optional: true,
      hints: [{ at: 1, action: 'release-jump' }],
      then: [{ kind: 'interact', entityId: 'npc-ada' }, { kind: 'wait', seconds: 1 }],
    },
    { id: 'to-north-pier', splineId: wtSplineId('toNorthPier'), maxSeconds: S.long, optional: true, hints: [{ at: 3, action: 'release-jump' }] },
    { id: 'ferry-north', splineId: wtSplineId('ferryNorth'), maxSeconds: S.long, optional: true, hints: [{ at: 2, action: 'release-jump' }] },
    // fish-glass-guppy (chapter 1): Mika at the hub tank, then the sandbar, between the two ferries.
    // Fork runs these on every hub pass. Before chapter 1 Mika has nothing to offer and the guppy is
    // picked up early; the story keeps it, and the sandbar trigger on a later pass completes the quest.
    {
      id: 'to-mika',
      splineId: wtSplineId('toMika'),
      maxSeconds: S.short,
      optional: true,
      hints: [{ at: 1, action: 'release-jump' }],
      then: [{ kind: 'interact', entityId: 'npc-mika-tank' }, { kind: 'wait', seconds: 1 }],
    },
    {
      id: 'glass-guppy',
      splineId: wtSplineId('guppy'),
      maxSeconds: S.long,
      optional: true,
      hints: [
        { at: 1, action: 'release-jump' },
        { at: 3, action: 'jump' },
      ],
    },
    {
      id: 'to-south-pier',
      splineId: wtSplineId('toSouthPier'),
      maxSeconds: S.long,
      optional: true,
      hints: [
        { at: 1, action: 'release-jump' },
        { at: 2, action: 'jump' },
        { at: 3, action: 'hold-jump' },
        { at: 4, action: 'release-jump' },
      ],
    },
    { id: 'ferry-south', splineId: wtSplineId('ferrySouth'), maxSeconds: S.long, optional: true, hints: [{ at: 2, action: 'release-jump' }] },

    // Back to the dock, so every exit spline starts at the gate. Required, so it runs on every pass.
    { id: 'to-piers', splineId: wtSplineId('toPiers'), maxSeconds: S.long, hints: [{ at: 1, action: 'release-jump' }], then: [{ kind: 'wait', seconds: 1 }] },

  ],
};
