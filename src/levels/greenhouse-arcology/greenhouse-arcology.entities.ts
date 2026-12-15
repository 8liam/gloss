import type { LevelInput } from '../../lib/contracts';
import { GA_FLATTENER } from './greenhouse-arcology.config';
import { LAYOUT, TIER3_TOP } from './greenhouse-arcology.geometry';
import { CHECKPOINTS, SEED_ORB, SPAWN } from './greenhouse-arcology.lines';
import { PATROLS, patrolSplineId, type PatrolZone } from './greenhouse-arcology.splines';

type EntityInput = LevelInput['entities'][number];

const { tier2, canopy, shelf, irrigationTower: tower, leaf, shaft } = LAYOUT;
const EAST = -90;
const NORTH = 180;
const SOUTH = 0;
const WEST = 90;

const npcs: EntityInput[] = [
  { type: 'npc', id: 'npc-dash-greenhouse', position: [1300, 0, -420], yaw: NORTH, characterId: 'dash', dialogueId: 'dash-defects' },
  { type: 'npc', id: 'npc-mika-greenhouse', position: [1350, 0, -1300], yaw: EAST, characterId: 'mika' },
  { type: 'npc', id: 'npc-mika-tower', position: [2050, 0, -900], yaw: EAST, characterId: 'mika' },
  {
    type: 'npc',
    id: 'npc-gardener',
    position: [3560, tier2.top, 2080],
    yaw: EAST,
    characterId: 'citizen',
    dialogueId: 'ga-gardener',
    ambientId: 'ga-citizens',
  },
  { type: 'npc', id: 'npc-mist-tender', position: [2180, TIER3_TOP, 1450], yaw: EAST, characterId: 'citizen', ambientId: 'ga-citizens' },
];

/** Checkpoints in line order: the sim only advances to a later one. */
const checkpoints: EntityInput[] = [
  { type: 'checkpoint', id: 'cp-terraces', position: CHECKPOINTS.terraces, yaw: EAST, radius: 128 },
  { type: 'checkpoint', id: 'cp-tier-1', position: CHECKPOINTS.tier1, yaw: EAST, radius: 160 },
  { type: 'checkpoint', id: 'cp-deck', position: CHECKPOINTS.deck, yaw: WEST, radius: 128 },
  { type: 'checkpoint', id: 'cp-top-terrace', position: CHECKPOINTS.topTerrace, yaw: WEST, radius: 160 },
  { type: 'checkpoint', id: 'cp-canopy', position: CHECKPOINTS.canopy, yaw: WEST, radius: 160 },
  { type: 'checkpoint', id: 'cp-lawn', position: CHECKPOINTS.lawn, yaw: SOUTH, radius: 200 },
];

const items: EntityInput[] = [
  { type: 'fish', id: 'fish-dropshadow-pufferfish', position: [1700, shelf.floor + 28, -1620], fishId: 'dropshadow-pufferfish' },
  { type: 'fish', id: 'fish-reflection-axolotl', position: [2300, tower.top + 36, -1240], fishId: 'reflection-axolotl' },
  { type: 'wallpaper', id: 'wallpaper-dew-leaf', position: [4200, leaf.top + 36, 2660], wallpaperId: 'dew-leaf' },
  // On the north lane, 320u before the line's end, so any end gate (128u) is reached only after passing it.
  { type: 'gadget', id: 'gadget-sticky-note', position: [2000, TIER3_TOP + 36, 1800], gadgetId: 'sticky-note' },
  { type: 'orb-pickup', id: 'orb-seed-catalogue', position: SEED_ORB, deliveryId: 'ga-seed-vault', radius: 64 },
  { type: 'orb-dropoff', id: 'orb-seed-vault', position: [(shaft.xMin + shaft.xMax) / 2, 36, (shaft.zMin + shaft.zMax) / 2], deliveryId: 'ga-seed-vault', radius: 96 },
];

/** Each Flattener starts on the first point of its patrol. Speeds and radii live in GA_FLATTENER. */
const flatteners: EntityInput[] = (Object.keys(PATROLS) as PatrolZone[]).map((zone) => {
  const { id, speed, aggroRadius } = GA_FLATTENER[zone];
  return { type: 'flattener', id, position: [...PATROLS[zone][0]], splineId: patrolSplineId(zone), speed, aggroRadius };
});

/** One sound per landmark machine. */
const sounds: EntityInput[] = [
  { type: 'sound', id: 'sound-misting-tower-north', position: [2200, 600, 1100], soundId: 'misting-tower', radius: 900 },
  { type: 'sound', id: 'sound-misting-tower-south', position: [900, 600, -1900], soundId: 'misting-tower', radius: 900 },
  { type: 'sound', id: 'sound-irrigation-pump', position: [2300, 200, -1200], soundId: 'irrigation-pump', radius: 700 },
  { type: 'sound', id: 'sound-canopy-radio', position: [1050, canopy.top + 200, 2450], soundId: 'canopy-radio', radius: 800 },
  { type: 'sound', id: 'sound-vault-fans', position: [(shaft.xMin + shaft.xMax) / 2, 60, (shaft.zMin + shaft.zMax) / 2], soundId: 'vault-fans', radius: 500 },
  { type: 'sound', id: 'sound-solar-inverter', position: [320, 480, 600], soundId: 'solar-inverter', radius: 1200 },
  { type: 'sound', id: 'sound-koi-waterfall', position: [2600, 120, 3000], soundId: 'waterfall', radius: 1000 },
];

/** Bonsai on every planter, a fern called Kevin, butterflies over the canopy. Render-only. */
const props: EntityInput[] = [
  { type: 'prop', id: 'bonsai-a1', position: [2800, 64, 300], propId: 'bonsai', rotation: [0, 0, 0], scale: 1 },
  { type: 'prop', id: 'bonsai-a2', position: [3200, 128, -300], propId: 'bonsai', rotation: [0, 40, 0], scale: 1.2 },
  { type: 'prop', id: 'bonsai-a3', position: [3600, 192, 300], propId: 'bonsai', rotation: [0, 80, 0], scale: 1 },
  { type: 'prop', id: 'bonsai-a4', position: [4250, 256, -300], propId: 'bonsai', rotation: [0, 120, 0], scale: 1.4 },
  { type: 'prop', id: 'bonsai-b1', position: [2800, 576, 2120], propId: 'bonsai', rotation: [0, 0, 0], scale: 1 },
  { type: 'prop', id: 'bonsai-b3', position: [1800, TIER3_TOP, 1450], propId: 'bonsai', rotation: [0, 200, 0], scale: 1.3 },
  { type: 'prop', id: 'fern-kevin', position: [3500, tier2.top, 2140], propId: 'fern', rotation: [0, 0, 0], scale: 1 },
  { type: 'prop', id: 'butterflies-canopy', position: [1100, canopy.top + 120, 1600], propId: 'butterfly-swarm', rotation: [0, 0, 0], scale: 1 },
  { type: 'prop', id: 'butterflies-atrium', position: [1800, 160, 400], propId: 'butterfly-swarm', rotation: [0, 0, 0], scale: 1 },
  { type: 'prop', id: 'mist-plume-north', position: [2200, 640, 1100], propId: 'mist-plume', rotation: [0, 0, 0], scale: 1 },
  { type: 'prop', id: 'mist-plume-south', position: [900, 640, -1900], propId: 'mist-plume', rotation: [0, 0, 0], scale: 1 },
];

export const entities: EntityInput[] = [
  { type: 'spawn', id: 'spawn', position: SPAWN, yaw: EAST },
  ...npcs,
  ...checkpoints,
  ...items,
  ...flatteners,
  ...sounds,
  ...props,
  // Koi pond in the fern garden: a visual water plane over the solid garden floor.
  { type: 'water', id: 'koi-pond', position: [2600, 1, 3000], size: [800, 400] },
];
