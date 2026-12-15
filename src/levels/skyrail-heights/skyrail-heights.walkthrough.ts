import type { WalkthroughInput } from '../../lib/contracts';
import { SKYRAIL_LEG_SECONDS as T, SKYRAIL_TALK_SECONDS as TALK } from './skyrail-heights.config';
import { FAST_LINE_HINTS, walkthroughSplineId as wt } from './skyrail-heights.splines';

/**
 * Skyrail Heights in story order. Main: arrive, run the bubble trail (which
 * also repaints the flattened east roofs past 60%), then hear Plain's
 * broadcast. Side content (optional) chains round the east roofs and ends
 * with Dash's maglev sprint back along the deck and a run back east to
 * Plain, where the exit to the hub starts.
 */
export const walkthrough: WalkthroughInput = {
  area: 'skyrail-heights',
  legs: [
    // main-skyrail-run: sh-arrival sits across the plaza fountain bend, just before the finish.
    { id: 'main-run', splineId: 'wt-main-run', hints: [...FAST_LINE_HINTS], maxSeconds: T.mainRun },
    {
      id: 'plain-broadcast',
      splineId: wt('toPlain'),
      hints: [{ at: 0, action: 'release-jump' }],
      maxSeconds: T.short,
      then: [
        { kind: 'interact', entityId: 'npc-plain-screen' },
        { kind: 'wait', seconds: TALK },
      ],
    },
    // sh-wallpaper-turbine-sunset
    {
      id: 'tomato-grower',
      splineId: wt('toGrower'),
      hints: [{ at: 0, action: 'release-jump' }],
      maxSeconds: T.short,
      optional: true,
      then: [
        { kind: 'interact', entityId: 'npc-tomato-grower' },
        { kind: 'wait', seconds: TALK },
      ],
    },
    {
      id: 'turbine-line',
      splineId: wt('turbine'),
      hints: [
        { at: 0, action: 'hold-jump' },
        { at: 5, action: 'release-jump' },
      ],
      maxSeconds: T.route,
      optional: true,
    },
    // sh-rooftop-relay
    {
      id: 'commuter',
      splineId: wt('turbineReturn'),
      hints: [
        { at: 0, action: 'hold-jump' },
        { at: 7, action: 'release-jump' },
      ],
      maxSeconds: T.route,
      optional: true,
      then: [
        { kind: 'interact', entityId: 'npc-commuter' },
        { kind: 'wait', seconds: TALK },
      ],
    },
    { id: 'rooftop-relay', splineId: wt('relay'), hints: [{ at: 0, action: 'hold-jump' }], maxSeconds: T.delivery, optional: true },
    // sh-antenna-boost
    {
      id: 'to-ada',
      splineId: wt('relayReturn'),
      hints: [
        { at: 0, action: 'hold-jump' },
        { at: 10, action: 'release-jump' },
      ],
      maxSeconds: T.route,
      optional: true,
      then: [
        { kind: 'interact', entityId: 'npc-ada-antenna' },
        { kind: 'wait', seconds: TALK },
      ],
    },
    { id: 'antenna-boost', splineId: wt('antenna'), hints: [{ at: 0, action: 'release-jump' }], maxSeconds: T.delivery, optional: true },
    // sh-gadget-mood-meter (Pip gives it: no NPC)
    { id: 'to-vents', splineId: wt('toVents'), hints: [{ at: 0, action: 'release-jump' }], maxSeconds: T.short, optional: true },
    {
      id: 'mood-meter-vents',
      splineId: wt('vents'),
      hints: [
        { at: 0, action: 'hold-jump' },
        { at: 3, action: 'release-jump' },
      ],
      maxSeconds: T.route,
      optional: true,
    },
    // fish-gradient-koi
    {
      id: 'mika',
      splineId: wt('toMika'),
      hints: [
        { at: 0, action: 'hold-jump' },
        { at: 2, action: 'release-jump' },
      ],
      maxSeconds: T.short,
      optional: true,
      then: [
        { kind: 'interact', entityId: 'npc-mika-koi' },
        { kind: 'wait', seconds: TALK },
      ],
    },
    {
      id: 'koi-pond',
      splineId: wt('koi'),
      hints: [
        { at: 0, action: 'hold-jump' },
        { at: 1, action: 'release-jump' },
        { at: 2, action: 'jump' },
      ],
      maxSeconds: T.short,
      optional: true,
    },
    // sh-trial-maglev-sprint
    {
      id: 'dash',
      splineId: wt('koiReturn'),
      hints: [{ at: 0, action: 'release-jump' }],
      maxSeconds: T.route,
      optional: true,
      then: [
        { kind: 'interact', entityId: 'npc-dash-skyrail' },
        { kind: 'wait', seconds: TALK },
      ],
    },
    {
      id: 'maglev-sprint',
      splineId: wt('maglevSprint'),
      // Land on the last stretch of deck: at full hop speed Wren flies off the west tower top past the finish.
      hints: [
        { at: 0, action: 'hold-jump' },
        { at: 4, action: 'release-jump' },
      ],
      maxSeconds: T.sprint,
      optional: true,
    },
    // Back to Plain, so a run with optional legs ends where the exit to the hub (exit-lagoon-key) starts.
    {
      id: 'sprint-return',
      splineId: wt('sprintReturn'),
      hints: [
        { at: 0, action: 'release-jump' },
        { at: 1, action: 'hold-jump' },
        { at: 5, action: 'release-jump' },
      ],
      maxSeconds: T.route,
      optional: true,
    },
  ],
};
