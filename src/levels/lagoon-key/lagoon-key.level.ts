import type { LevelInput } from '../../lib/contracts';
import { LAGOON_GLOSS_RESOLUTION, LAGOON_HEIGHTS, LAGOON_PARS } from './lagoon-key.config';
import { lagoonEntities, lagoonTriggers } from './lagoon-key.entities';
import { lagoonBrushes, lagoonLadders } from './lagoon-key.geometry';
import { ISLAND, NORTH_PIER, PIER } from './lagoon-key.layout';
import { lagoonSplines } from './lagoon-key.splines';

/**
 * Lagoon Key: the hub and tutorial. White sand, turquoise shallows, a
 * boardwalk, dunes, a turbine ridge with a surf dune down its flank, and the
 * lighthouse on the north-west headland. See docs/levels/lagoon-key.md.
 */
export const level: LevelInput = {
  formatVersion: 1,
  id: 'lagoon-key',
  name: 'Lagoon Key',
  sky: 'noon-bay',
  brushes: lagoonBrushes(),
  ladders: lagoonLadders(),
  entities: lagoonEntities(),
  triggers: lagoonTriggers(),
  splines: lagoonSplines(),
  routes: [
    {
      id: 'lk-fast-line',
      kind: 'fast-line',
      splineId: 'fast-line',
      parSeconds: LAGOON_PARS.fastLine,
      hints: [
        // Run the boardwalk, jump the two logs, then hop.
        { at: 0, action: 'release-jump' },
        { at: 1, action: 'jump' },
        { at: 2, action: 'jump' },
        { at: 3, action: 'hold-jump' },
        // Settle to run speed for the ridge ladder, hop again on top.
        { at: 7, action: 'release-jump' },
        { at: 11, action: 'hold-jump' },
      ],
    },
    { id: 'lk-dune-loop', kind: 'time-trial', splineId: 'dune-loop', parSeconds: LAGOON_PARS.duneLoop },
    { id: 'lk-first-orb', kind: 'delivery', splineId: 'first-orb-line', parSeconds: LAGOON_PARS.firstOrb },
    { id: 'lk-ferry-north', kind: 'delivery', splineId: 'ferry-north-line', parSeconds: LAGOON_PARS.ferryNorth },
    { id: 'lk-ferry-south', kind: 'delivery', splineId: 'ferry-south-line', parSeconds: LAGOON_PARS.ferrySouth },
  ],
  glossField: {
    resolution: LAGOON_GLOSS_RESOLUTION,
    boundsMin: [ISLAND.minX, NORTH_PIER.endZ - PIER.halfWidth],
    boundsMax: [ISLAND.maxX, -(NORTH_PIER.endZ - PIER.halfWidth)],
    // The hub is never flattened: always 100%, so no flat regions.
    initial: 'glossy',
    flatRegions: [],
  },
  killPlaneY: LAGOON_HEIGHTS.killPlane,
};
