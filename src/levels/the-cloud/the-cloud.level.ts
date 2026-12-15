import type { LevelInput } from '../../lib/contracts';
import { ascent } from './the-cloud.ascent';
import { chamber } from './the-cloud.chamber';
import { TC_GLOSS_RESOLUTION, TC_KILL_PLANE_Y, TC_PARS, TC_ROUTES } from './the-cloud.config';
import { gauntlet } from './the-cloud.gauntlet';
import { LINES } from './the-cloud.lines';
import { packets } from './the-cloud.packets';
import type { Section } from './the-cloud.types';

/**
 * The Cloud (chapter 5, finale). Climb out of the bay into the server space,
 * run the surf and bhop gauntlet while Clarity flattens the floors, and
 * choose at the original servers. See docs/levels/the-cloud.md.
 */
// Packets first: its checkpoint must sort before the main line's (checkpoints only advance forward).
const sections: Section[] = [packets, ascent, gauntlet, chamber];

export const level: LevelInput = {
  formatVersion: 1,
  id: 'the-cloud',
  name: 'The Cloud',
  sky: 'cloud-interior',
  brushes: sections.flatMap((s) => s.brushes),
  ladders: sections.flatMap((s) => s.ladders ?? []),
  entities: sections.flatMap((s) => s.entities),
  triggers: sections.flatMap((s) => s.triggers ?? []),
  splines: [
    ...sections.flatMap((s) => s.splines ?? []),
    { id: 'tc-gauntlet-line', points: LINES.gauntletRoute.points },
    { id: 'tc-packets-line', points: LINES.packetsRoute.points },
    { id: 'wt-ascent', points: LINES.wtAscent.points },
    { id: 'wt-packets', points: LINES.wtPackets.points },
    { id: 'wt-gauntlet', points: LINES.wtGauntlet.points },
    { id: 'wt-exit', points: LINES.wtExit.points },
  ],
  routes: [
    { id: TC_ROUTES.gauntlet, kind: 'fast-line', splineId: 'tc-gauntlet-line', parSeconds: TC_PARS.gauntlet, hints: LINES.gauntletRoute.hints },
    { id: TC_ROUTES.packets, kind: 'time-trial', splineId: 'tc-packets-line', parSeconds: TC_PARS.packets, hints: LINES.packetsRoute.hints },
  ],
  glossField: {
    resolution: TC_GLOSS_RESOLUTION,
    boundsMin: [-2200, -1600],
    boundsMax: [13000, 1000],
    initial: 'mixed',
    flatRegions: sections.flatMap((s) => s.flatRegions ?? []),
  },
  killPlaneY: TC_KILL_PLANE_Y,
};
