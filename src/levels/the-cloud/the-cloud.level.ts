import type { LevelInput, Vec3Tuple } from '../../lib/contracts';
import { ascent } from './the-cloud.ascent';
import { chamber } from './the-cloud.chamber';
import { TC_BUBBLE_HEIGHT, TC_GLOSS_RESOLUTION, TC_KILL_PLANE_Y, TC_PARS, TC_ROUTES } from './the-cloud.config';
import { gauntlet } from './the-cloud.gauntlet';
import { LINES } from './the-cloud.lines';
import { packets } from './the-cloud.packets';
import type { EntityInput, LinePiece, Section } from './the-cloud.types';

/**
 * The Cloud (chapter 5, finale). Climb out of the bay into the server space,
 * run the surf and bhop gauntlet while Clarity flattens the floors, and
 * choose at the original servers. See docs/levels/the-cloud.md.
 */
// Packets first: its checkpoint must sort before the main line's (checkpoints only advance forward).
const sections: Section[] = [packets, ascent, gauntlet, chamber];

/** Wayfinding: a bubble over the middle of every horizontal-ish segment of a line. Bubbles, never red runner-vision. */
function bubbleTrail(prefix: string, line: LinePiece): EntityInput[] {
  return line.points.flatMap((a, i): EntityInput[] => {
    const b = line.points[i + 1];
    if (!b || Math.hypot(b[0] - a[0], b[2] - a[2]) < Math.abs(b[1] - a[1])) return [];
    const position: Vec3Tuple = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + TC_BUBBLE_HEIGHT, (a[2] + b[2]) / 2];
    return [{ type: 'prop', id: `${prefix}-bubble-${i}`, position, propId: 'bubble-trail', rotation: [0, 0, 0], scale: 1 }];
  });
}

export const level: LevelInput = {
  formatVersion: 1,
  id: 'the-cloud',
  name: 'The Cloud',
  sky: 'cloud-interior',
  brushes: sections.flatMap((s) => s.brushes),
  ladders: sections.flatMap((s) => s.ladders ?? []),
  entities: [
    ...sections.flatMap((s) => s.entities),
    ...bubbleTrail('gauntlet', LINES.gauntletRoute),
    ...bubbleTrail('packets', LINES.packetsRoute),
  ],
  triggers: sections.flatMap((s) => s.triggers ?? []),
  splines: [
    ...sections.flatMap((s) => s.splines ?? []),
    { id: 'tc-gauntlet-line', points: LINES.gauntletRoute.points },
    { id: 'tc-packets-line', points: LINES.packetsRoute.points },
    { id: 'wt-ascent', points: LINES.wtAscent.points },
    { id: 'wt-packets', points: LINES.wtPackets.points },
    { id: 'wt-gauntlet', points: LINES.wtGauntlet.points },
    { id: 'exit-lagoon-key', points: LINES.exitLagoonKey.points },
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
