import type { WalkthroughInput } from '../../lib/contracts';
import { TC_LEG_SECONDS } from './the-cloud.config';
import { LINES } from './the-cloud.lines';

/**
 * Scripted playthrough of the Cloud, in story order: the optional packet
 * stream for the wallpaper (a round trip from the spawn, up the climb and
 * back down to the shelf), the climb (tc-ascent), the gauntlet into the
 * original servers (finish
 * tc-gauntlet, repaint the flat floors, Pip's confession at the door), the
 * final council and choice. The choice ends the game, so no leg follows it;
 * the lift home (`tc-lift-home`, spline `exit-lagoon-key`, which the
 * playthrough driver walks to leave the area) is driven by the walkthrough
 * test after the choice instead.
 */
export const walkthrough: WalkthroughInput = {
  area: 'the-cloud',
  legs: [
    {
      id: 'tc-packet-stream',
      splineId: 'wt-packets',
      hints: LINES.wtPackets.hints,
      maxSeconds: TC_LEG_SECONDS.packets,
      optional: true,
    },
    { id: 'tc-climb', splineId: 'wt-ascent', hints: LINES.wtAscent.hints, maxSeconds: TC_LEG_SECONDS.ascent },
    {
      id: 'tc-run-the-gauntlet',
      splineId: 'wt-gauntlet',
      hints: LINES.wtGauntlet.hints,
      maxSeconds: TC_LEG_SECONDS.gauntlet,
      then: [
        { kind: 'interact', entityId: 'npc-council-ada' },
        { kind: 'choose', choiceId: 'final-choice', option: 'from-playthrough' },
      ],
    },
  ],
};
