import type { LevelInput } from '../../lib/contracts';
import { SKYRAIL_GEOMETRY as G, SKYRAIL_PARS as P } from './skyrail-heights.config';
import { eastHubBrushes, eastHubLadders } from './skyrail-heights.east-hub';
import { levelEntities, levelTriggers, PATROL_SPLINES } from './skyrail-heights.entities';
import { SPAN } from './skyrail-heights.layout';
import { mainLineBrushes, mainLineLadders } from './skyrail-heights.main-line';
import { FAST_LINE_HINTS, levelSplines } from './skyrail-heights.splines';

/**
 * Skyrail Heights (chapter 2): a long rooftop run across glass offices,
 * a rooftop garden, water tanks and the maglev deck, into the flattened
 * east roofs. See docs/levels/skyrail-heights.md.
 */
export const level: LevelInput = {
  formatVersion: 1,
  id: 'skyrail-heights',
  name: 'Skyrail Heights',
  sky: 'golden-hour',
  brushes: [...mainLineBrushes(), ...eastHubBrushes()],
  ladders: [...mainLineLadders(), ...eastHubLadders()],
  entities: levelEntities(),
  triggers: levelTriggers(),
  splines: levelSplines(PATROL_SPLINES),
  routes: [
    { id: 'sh-bubble-trail', kind: 'fast-line', splineId: 'fast-line', parSeconds: P.bubbleTrail, hints: [...FAST_LINE_HINTS] },
    { id: 'sh-maglev-sprint', kind: 'time-trial', splineId: 'maglev-sprint', parSeconds: P.maglevSprint },
    { id: 'sh-turbine-sunset-line', kind: 'time-trial', splineId: 'turbine-sunset-line', parSeconds: P.turbineSunsetLine },
    { id: 'sh-mood-meter-vents', kind: 'time-trial', splineId: 'mood-meter-vents', parSeconds: P.moodMeterVents },
    // Delivery pars. The test drives these splines from orb to dropoff.
    { id: 'sh-rooftop-relay', kind: 'delivery', splineId: 'rooftop-relay', parSeconds: P.rooftopRelay, hints: [] },
    { id: 'sh-antenna-orb', kind: 'delivery', splineId: 'antenna-orb', parSeconds: P.antennaOrb, hints: [{ at: 0, action: 'release-jump' }] },
  ],
  glossField: {
    resolution: 256,
    boundsMin: [SPAN.station[0] - 128, -2560],
    boundsMax: [SPAN.turbinePlaza[1] + 128, 2944],
    initial: 'mixed',
    // Clarity got here first: the east end of the maglev deck, the antenna farm and the turbine plaza.
    flatRegions: [
      { min: [8400, -128], max: [SPAN.rail[1], 128] },
      { min: [SPAN.antennaFarm[0], -192], max: [SPAN.antennaFarm[1], 192] },
      { min: [SPAN.turbinePlaza[0], -192], max: [12032, 192] },
    ],
  },
  killPlaneY: G.killPlaneY,
};
