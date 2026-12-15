import type { LevelInput } from '../../lib/contracts';
import { entities } from './greenhouse-arcology.entities';
import { brushes, ladders } from './greenhouse-arcology.geometry';
import { routeSplines, walkthroughSplines } from './greenhouse-arcology.splines';
import { triggers } from './greenhouse-arcology.triggers';

/**
 * Greenhouse Arcology (chapter 3). A vertical arcology of bonsai terraces:
 * hop the atrium, crouch-jump the planter steps, climb two vine trellises,
 * and surf the solar-glass roof back down to the lawn. See
 * docs/levels/greenhouse-arcology.md for the line and the gates.
 */
export const level: LevelInput = {
  formatVersion: 1,
  id: 'greenhouse-arcology',
  name: 'Greenhouse Arcology',
  sky: 'greenhouse-mist',
  brushes,
  ladders,
  entities,
  triggers,
  splines: [...routeSplines.map(({ id, points, closed }) => ({ id, points, closed })), ...walkthroughSplines],
  routes: routeSplines.flatMap((s) => (s.route ? [{ id: s.route.id, kind: s.route.kind, splineId: s.id, parSeconds: s.route.parSeconds, hints: s.hints }] : [])),
  glossField: {
    resolution: 128,
    boundsMin: [-2100, -3100],
    boundsMax: [4700, 3700],
    initial: 'mixed',
    // Clarity has reached the lower terraces: the atrium tiles and the middle of the A planters start flat.
    // The planter strip runs along the climb lane; its outer edges, under the terrace Flatteners, kept their shine.
    flatRegions: [
      { min: [800, -1100], max: [2400, 700] },
      { min: [2600, -200], max: [4100, 200] },
    ],
  },
  killPlaneY: -512,
};
