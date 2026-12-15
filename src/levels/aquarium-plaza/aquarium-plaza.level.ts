import type { LevelInput } from '../../lib/contracts';
import { AP_GLOSS, AP_KILL_PLANE_Y } from './aquarium-plaza.config';
import { entities } from './aquarium-plaza.entities';
import { brushes, ladders } from './aquarium-plaza.geometry';
import { routes, splines } from './aquarium-plaza.paths';
import { triggers } from './aquarium-plaza.triggers';

/**
 * Aquarium Plaza (chapter 1, teaches surf). A civic plaza of fish tanks,
 * glass tube tunnels and glass slides. Clarity has flattened the south-west
 * quarter: its tanks are solid tile now, and the Flatteners patrol there.
 * See docs/levels/aquarium-plaza.md.
 */
export const level: LevelInput = {
  formatVersion: 1,
  id: 'aquarium-plaza',
  name: 'Aquarium Plaza',
  sky: 'noon-bay',
  brushes,
  ladders,
  entities,
  triggers,
  splines,
  routes,
  glossField: {
    resolution: AP_GLOSS.resolution,
    boundsMin: [-800, -1800],
    boundsMax: [8800, 3400],
    initial: 'mixed',
    // The flattened quarter.
    flatRegions: [{ min: [-800, 600], max: [2400, 3400] }],
  },
  killPlaneY: AP_KILL_PLANE_Y,
};
