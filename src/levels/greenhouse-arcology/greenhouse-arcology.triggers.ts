import type { LevelInput } from '../../lib/contracts';
import { LAYOUT } from './greenhouse-arcology.geometry';

type TriggerInput = NonNullable<LevelInput['triggers']>[number];

const { canopy, shelf, irrigationTower: tower, leaf, pier, atrium } = LAYOUT;
/** Trigger boxes reach this far above the floor they sit on. */
const REACH = 240;
/** East edge of the radio band on the canopy. */
const RADIO_BAND_EAST = 900;

/** Reach objectives fire `trigger/entered` with the trigger id; the event string only labels them. */
const reach = (id: string, min: TriggerInput['min'], max: TriggerInput['max']): TriggerInput => ({ id, kind: 'event', min, max, event: `reach:${id}` });

export const triggers: TriggerInput[] = [
  // Main quest: a band across the atrium tiles, then the canopy deck by the second trellis.
  reach('ga-atrium', [1100, -16, atrium.zMin], [1250, REACH, canopy.zMin]),
  reach('ga-canopy', [1300, canopy.top, canopy.zMin], [canopy.xMax, canopy.top + REACH, canopy.zMax]),
  // Ada's radio on the canopy plays the deprecation list. The call stops Wren, so the band sits on the far west edge by
  // the roof: a Flattener that picked Wren up at the trellis-2 top has lost them by then.
  { id: 'ga-canopy-radio', kind: 'event', min: [canopy.xMin + 20, canopy.top, canopy.zMin], max: [RADIO_BAND_EAST, canopy.top + REACH, canopy.zMax], event: 'talk:ada-deprecation-list' },
  // Skill gates. Each box sits where only its skill puts the hull.
  reach('ga-dropshadow-pufferfish-shelf', [shelf.xMin + shelf.wall, shelf.floor, shelf.zMin + 20], [shelf.xMax - shelf.wall, shelf.ceiling, shelf.zMax - 20]),
  reach('ga-reflection-axolotl-ledge', [tower.min[0], tower.top, tower.min[1]], [tower.max[0], tower.top + REACH, tower.max[1]]),
  reach('ga-dew-leaf-ledge', [leaf.min[0], leaf.top, leaf.min[1]], [leaf.max[0], leaf.top + REACH, leaf.max[1]]),
  // The pier west of the lawn, at the base of the arcology, goes back to Lagoon Key.
  { id: 'ga-exit-lagoon-key', kind: 'area-exit', min: [pier.min[0], -64, pier.min[1]], max: [pier.min[0] + 200, REACH, pier.max[1]], targetArea: 'lagoon-key' },
];
