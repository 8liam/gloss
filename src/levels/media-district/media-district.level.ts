import type { LevelInput } from '../../lib/contracts';
import { MD_ENTITIES, MD_PATROL_SPLINES, MD_TRIGGERS } from './media-district.entities';
import { MD_BRUSHES, MD_LADDERS } from './media-district.geometry';
import { MD_GLOSS_RESOLUTION, MD_KILL_PLANE_Y } from './media-district.config';
import { MD_ROUTES, MD_SPLINES } from './media-district.routes';
import { MD_WALKTHROUGH_SPLINES } from './media-district.walkthrough-splines';

/**
 * Chapter 4: the Media District. Half flat already, the most Flatteners,
 * and lines that need surf, bhop and crouch-jump in one breath.
 * See docs/levels/media-district.md for the map and the fast line.
 */
export const level: LevelInput = {
  formatVersion: 1,
  id: 'media-district',
  name: 'Media District',
  sky: 'media-dusk',
  brushes: MD_BRUSHES,
  ladders: MD_LADDERS,
  entities: MD_ENTITIES,
  triggers: MD_TRIGGERS,
  splines: [...MD_SPLINES, ...MD_PATROL_SPLINES, ...MD_WALKTHROUGH_SPLINES],
  routes: MD_ROUTES,
  glossField: {
    resolution: MD_GLOSS_RESOLUTION,
    boundsMin: [-768, -3968],
    boundsMax: [8896, 2560],
    initial: 'mixed',
    flatRegions: [
      // Broadcast Avenue's centre lanes, flattened first.
      { min: [1024, -192], max: [3584, 192] },
      // Signal Gorge under the Big Screen (void, so it never counts toward restoring).
      { min: [3584, -640], max: [4484, 640] },
      // The Low Feed's main street, the band the fast line crosses.
      { min: [4484, -448], max: [7552, 448] },
      // Captain's sinkhole: the gap is void, and the island corner where Captain sits is the flattest ground in the district.
      { min: [4484, -2816], max: [5888, -2048] },
      { min: [4992, -3392], max: [5248, -3136] },
    ],
  },
  killPlaneY: MD_KILL_PLANE_Y,
};
