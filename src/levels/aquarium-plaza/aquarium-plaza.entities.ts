import { AP_FLATTENERS } from './aquarium-plaza.config';
import type { EntityInput } from './aquarium-plaza.types';

const F = AP_FLATTENERS;

/**
 * Checkpoints advance in this order only, so they follow the story: pier,
 * slide deck, east landing, then the plaza stations. Gate checkpoints sit at
 * tower and bench bases so a failed attempt restarts at the climb.
 */
const checkpoints: EntityInput[] = [
  { type: 'checkpoint', id: 'cp-slide-deck', position: [3700, 776, -1000], yaw: -90, radius: 160 },
  { type: 'checkpoint', id: 'cp-east-landing', position: [7800, 8, -900], yaw: 180, radius: 200 },
  { type: 'checkpoint', id: 'cp-fountain', position: [3480, 8, 1000], yaw: -90, radius: 128 },
  { type: 'checkpoint', id: 'cp-lifeguard-tower', position: [-550, 8, 2200], yaw: 180, radius: 96 },
  { type: 'checkpoint', id: 'cp-mika-bench', position: [4000, 8, 2000], yaw: 180, radius: 64 },
  { type: 'checkpoint', id: 'cp-cafe', position: [8300, 8, 300], yaw: 180, radius: 96 },
  { type: 'checkpoint', id: 'cp-ring-tank', position: [5200, 8, 1150], yaw: -90, radius: 96 },
  { type: 'checkpoint', id: 'cp-ring-roof', position: [5680, 1096, 1400], yaw: 0, radius: 64 },
  { type: 'checkpoint', id: 'cp-board-stairs', position: [2200, 8, 1500], yaw: -90, radius: 96 },
  { type: 'checkpoint', id: 'cp-weather-tower', position: [8050, 8, 900], yaw: 180, radius: 96 },
];

const npcs: EntityInput[] = [
  { type: 'npc', id: 'npc-plain-billboard', position: [640, 1024, -1150], yaw: 0, characterId: 'plain', dialogueId: 'plain-first-contact' },
  { type: 'npc', id: 'npc-mika', position: [3560, 0, 1040], yaw: -135, characterId: 'mika', dialogueId: 'mika-meet' },
  { type: 'npc', id: 'npc-mika-bench', position: [4090, 0, 2040], yaw: 180, characterId: 'mika' },
  { type: 'npc', id: 'npc-dash-plaza', position: [5300, 0, 1320], yaw: -90, characterId: 'dash', dialogueId: 'dash-race-chat-1' },
  { type: 'npc', id: 'npc-lunch-crowd', position: [8380, 0, 300], yaw: 90, characterId: 'citizen', ambientId: 'ap-citizens' },
  { type: 'npc', id: 'npc-fountain-kid', position: [4460, 0, 1960], yaw: 45, characterId: 'citizen', ambientId: 'ap-citizens' },
];

/** Collectibles sit just past their skill gates. */
const collectibles: EntityInput[] = [
  { type: 'fish', id: 'fish-chrome-clownfish', position: [1040, 260, 2512], fishId: 'chrome-clownfish' },
  { type: 'fish', id: 'fish-bevel-tetra', position: [4000, 118, 2690], fishId: 'bevel-tetra' },
  { type: 'gadget', id: 'gadget-weather', position: [8000, 356, 2540], gadgetId: 'weather-gadget' },
  { type: 'wallpaper', id: 'wallpaper-bubble-dawn', position: [4130, 320, 1515], wallpaperId: 'bubble-dawn' },
];

const deliveries: EntityInput[] = [
  { type: 'orb-pickup', id: 'orb-cafe', position: [8300, 40, 560], deliveryId: 'ap-kiosk-refill', radius: 96 },
  { type: 'orb-dropoff', id: 'orb-kiosk', position: [4000, 40, 1000], deliveryId: 'ap-kiosk-refill', radius: 96 },
];

/** Flatteners patrol the flattened quarter, where a stop is most tempting, and the long plaza run of the fast line. */
const flatteners: EntityInput[] = [
  { type: 'flattener', id: 'flattener-clownfish-tank', position: [1300, F.hover, 2300], splineId: 'patrol-clownfish-tank', speed: F.speed, aggroRadius: F.aggroRadius },
  { type: 'flattener', id: 'flattener-quarter-west', position: [60, F.hover, 900], splineId: 'patrol-quarter-west', speed: F.speed, aggroRadius: F.aggroRadius },
  { type: 'flattener', id: 'flattener-plaza-north', position: [4600, F.hover, 420], splineId: 'patrol-plaza-north', speed: F.speed, aggroRadius: F.aggroRadius },
  { type: 'flattener', id: 'flattener-quarter-east', position: [1650, F.hover, 950], splineId: 'patrol-quarter-east', speed: F.speed, aggroRadius: F.aggroRadius },
];

/** One sound per landmark machine. */
const sounds: EntityInput[] = [
  { type: 'sound', id: 'sound-tube-hum', position: [1400, 1120, -1000], soundId: 'tube-hum', radius: 900 },
  { type: 'sound', id: 'sound-billboard', position: [650, 1300, -1280], soundId: 'billboard-chime', radius: 800 },
  { type: 'sound', id: 'sound-hall-tanks', position: [1400, 600, -1460], soundId: 'tank-filter', radius: 1000 },
  { type: 'sound', id: 'sound-shark-pool', position: [4600, -200, -1000], soundId: 'pool-pump', radius: 1600 },
  { type: 'sound', id: 'sound-fountain', position: [4000, 120, 1500], soundId: 'fountain-pump', radius: 900 },
  { type: 'sound', id: 'sound-kiosk', position: [4000, 80, 910], soundId: 'kiosk-drip', radius: 300 },
  { type: 'sound', id: 'sound-filter-duct', position: [4000, 130, 2700], soundId: 'duct-filter', radius: 400 },
  { type: 'sound', id: 'sound-ring-tank', position: [6000, 500, 1400], soundId: 'jelly-tank-hum', radius: 1100 },
  { type: 'sound', id: 'sound-shark-tank', position: [8100, 160, 2700], soundId: 'shark-tank-filter', radius: 900 },
  { type: 'sound', id: 'sound-reef-wall', position: [5600, 300, 3300], soundId: 'tank-filter', radius: 1400 },
];

const water: EntityInput[] = [
  { type: 'water', id: 'water-shark-pool', position: [4600, -260, -1000], size: [5200, 1600] },
  { type: 'water', id: 'water-fountain', position: [4000, 20, 1500], size: [736, 736] },
  { type: 'water', id: 'water-hall-tank-n', position: [1400, 1100, -1462], size: [1200, 476] },
  { type: 'water', id: 'water-hall-tank-s', position: [1400, 1100, -538], size: [1200, 476] },
  { type: 'water', id: 'water-ring-tank', position: [6000, 1040, 1400], size: [800, 800] },
  { type: 'water', id: 'water-shark-tank', position: [8100, 290, 2700], size: [1000, 800] },
  { type: 'water', id: 'water-reef-wall', position: [5600, 560, 3300], size: [6400, 200] },
];

const props: EntityInput[] = [
  { type: 'prop', id: 'prop-ferry-sign', position: [-700, 1024, -1000], propId: 'ferry-sign-lagoon-key', rotation: [0, -90, 0], scale: 1 },
  { type: 'prop', id: 'prop-cafe-tables', position: [8350, 0, 820], propId: 'cafe-table-set', rotation: [0, 0, 0], scale: 1 },
  { type: 'prop', id: 'prop-flat-fish-icons', position: [600, 0, 1800], propId: 'flat-fish-icon-cluster', rotation: [0, 0, 0], scale: 1.5 },
];

export const entities: EntityInput[] = [
  { type: 'spawn', id: 'spawn', position: [-300, 1032, -1000], yaw: -90 },
  ...checkpoints,
  ...npcs,
  ...collectibles,
  ...deliveries,
  ...flatteners,
  ...sounds,
  ...water,
  ...props,
];
