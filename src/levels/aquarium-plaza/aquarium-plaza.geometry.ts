import { box, decor, flatTank, ladderTower, surfRamp, tank, tubeX, vTrough, wedgeX } from './aquarium-plaza.builders';
import { AP_SURF } from './aquarium-plaza.config';
import type { BrushInput, LadderInput } from './aquarium-plaza.types';

/**
 * Aquarium Plaza geometry. X runs east, Z runs south, Y is up; the plaza
 * floor is y = 0. The north half is the tank hall: an arrival pier and a
 * glass tube at y = 1024, then a glass V-slide and two chained slides over
 * the shark pool. The south half is the open plaza: fountain in the middle,
 * the flattened quarter in the south-west, the tank ring and shark tank east.
 */

const boundary: BrushInput[] = [
  box({ id: 'bound-n', min: [-832, -576, -1832], max: [8832, 1800, -1800], material: 'glass' }),
  box({ id: 'bound-s', min: [-832, -64, 3400], max: [8832, 1800, 3432], material: 'glass' }),
  box({ id: 'bound-w', min: [-832, -576, -1800], max: [-800, 1800, 3400], material: 'glass' }),
  box({ id: 'bound-e', min: [8800, -576, -1800], max: [8832, 1800, 3400], material: 'glass' }),
];

const floors: BrushInput[] = [
  box({ id: 'hall-floor', min: [-800, -64, -1800], max: [2000, 0, -200], material: 'tile' }),
  box({ id: 'plaza-floor', min: [-800, -64, -200], max: [8800, 0, 3400], material: 'tile', tags: ['caustic'] }),
  box({ id: 'east-landing', min: [7200, -64, -1800], max: [8800, 0, -200], material: 'tile', tags: ['route'] }),
  box({ id: 'pool-bed', min: [2000, -576, -1800], max: [7200, -512, -200], material: 'tile', tags: ['caustic'] }),
];

/** Fish tanks set into the south wall. The flattened quarter's share has gone to solid tile. */
const wallTanks: BrushInput[] = [
  flatTank('wall-tank-flat', [-800, 0, 3200], [2400, 600, 3400]),
  ...tank('wall-tank-reef', [2400, 0, 3200], [8800, 600, 3400], ['landmark']),
];

/** Arrival pier, tube tunnel through the hall tanks, Plain's billboard. */
const hall: BrushInput[] = [
  box({ id: 'pier', min: [-800, 0, -1256], max: [800, 1024, -744], material: 'concrete', tags: ['route'] }),
  box({ id: 'pier-rail-n', min: [-720, 1024, -1256], max: [800, 1100, -1248], material: 'glass' }),
  box({ id: 'pier-rail-s', min: [-720, 1024, -752], max: [800, 1100, -744], material: 'glass' }),
  ...tubeX('tube-a', [800, 2000], -1000, 1024, 192, 224),
  ...tank('tank-hall-n', [800, 0, -1700], [2000, 1200, -1224], ['landmark']),
  ...tank('tank-hall-s', [800, 0, -776], [2000, 1200, -300]),
  decor({ id: 'plain-billboard', min: [300, 1120, -1300], max: [1000, 1480, -1280], material: 'screen', tags: ['landmark'] }),
];

/**
 * The surf lesson. Slide 1 is a V-trough that cannot be failed. Then two
 * chained slides over the shark pool, the second catching the drift of the
 * first, and a transfer onto the east landing.
 */
const sharkPool: BrushInput[] = [
  ...vTrough('slide-1', [2000, 3400], -1000, 896, 200, AP_SURF.trough),
  box({ id: 'slide-deck', min: [3500, 704, -1200], max: [4100, 768, -800], material: 'glossy-plastic', tags: ['route'] }),
  decor({ id: 'slide-deck-post', min: [3760, -512, -1040], max: [3840, 704, -960], material: 'chrome' }),
  surfRamp({ id: 'shark-ramp-1', axis: 'x', span: [4200, 5600], top: [-940, 790], face: -1, angle: AP_SURF.chain, slope: 720, tags: ['route'] }),
  surfRamp({ id: 'shark-ramp-2', axis: 'x', span: [5800, 7200], top: [-1250, 600], face: 1, angle: AP_SURF.chain, slope: 720, tags: ['route'] }),
  ...tank('shark-pool-tank-n', [2000, -512, -1800], [7200, 400, -1600]),
];

/** Fountain: basin with a respawning water trigger, a glass pillar, a diving board and a lily pad. */
const fountain: BrushInput[] = [
  box({ id: 'basin-rim-n', min: [3600, 0, 1100], max: [4400, 64, 1132], material: 'chrome', tags: ['landmark'] }),
  box({ id: 'basin-rim-s', min: [3600, 0, 1868], max: [4400, 64, 1900], material: 'chrome', tags: ['landmark'] }),
  box({ id: 'basin-rim-w', min: [3600, 0, 1132], max: [3632, 64, 1868], material: 'chrome', tags: ['landmark'] }),
  box({ id: 'basin-rim-e', min: [4368, 0, 1132], max: [4400, 64, 1868], material: 'chrome', tags: ['landmark'] }),
  box({ id: 'fountain-pillar', min: [3940, 0, 1440], max: [4060, 640, 1560], material: 'glass', tags: ['landmark'] }),
  decor({ id: 'bubble-column', min: [4070, 40, 1440], max: [4230, 900, 1600], material: 'water', tags: ['bubbles'] }),
  box({ id: 'diving-board', min: [3400, 0, 1460], max: [3800, 448, 1540], material: 'glossy-plastic' }),
  wedgeX('diving-board-ramp', [2800, 3400], [1460, 1540], [0, 448], 'glossy-plastic'),
  box({ id: 'lily-pad', min: [4150, 0, 1380], max: [4400, 32, 1620], material: 'glossy-plastic' }),
  box({ id: 'water-kiosk', min: [3960, 0, 880], max: [4040, 140, 940], material: 'glossy-plastic', tags: ['landmark'] }),
];

/** Filter housing south of the fountain. The duct mouth is 66u above Mika's bench: a crouch-jump, nothing less. */
const filterHousing: BrushInput[] = [
  box({ id: 'mika-bench', min: [3900, 0, 2440], max: [4100, 16, 2600], material: 'wood' }),
  box({ id: 'filter-w', min: [3800, 0, 2600], max: [3940, 400, 2800], material: 'metal' }),
  box({ id: 'filter-e', min: [4060, 0, 2600], max: [4200, 400, 2800], material: 'metal' }),
  box({ id: 'filter-sill', min: [3940, 0, 2600], max: [4060, 82, 2800], material: 'metal' }),
  box({ id: 'filter-lintel', min: [3940, 178, 2600], max: [4060, 400, 2800], material: 'metal' }),
  box({ id: 'filter-back', min: [3940, 82, 2780], max: [4060, 178, 2800], material: 'metal' }),
];

/** The flattened quarter: tanks Clarity turned to tile, and the clownfish gate. */
const clownfishTower = ladderTower({ id: 'lifeguard-tower', min: [-700, 0, 2400], max: [-400, 512, 2700], ladderFace: '-z', material: 'glossy-plastic' });
const flatQuarter: BrushInput[] = [
  flatTank('flat-tank-nw', [-800, 0, 600], [-500, 300, 1000]),
  flatTank('flat-tank-mid', [1500, 0, 600], [1800, 260, 760]),
  flatTank('flat-tank-se', [2000, 0, 2800], [2400, 340, 3200]),
  ...clownfishTower.brushes,
  surfRamp({ id: 'clownfish-slide', axis: 'x', span: [-390, 700], top: [2610, 560], face: -1, angle: AP_SURF.gate, slope: 640 }),
  flatTank('clownfish-tank', [800, 0, 2350], [1200, 224, 2750]),
];

/** The tank ring: a jellyfish tank wrapped by three descending slides. */
const ringTank: BrushInput[] = [
  ...tank('ring-tank', [5600, 0, 1000], [6400, 1088, 1800], ['landmark']),
  surfRamp({ id: 'ring-slide-n', axis: 'x', span: [5800, 6800], top: [1000, 1060], face: -1, angle: AP_SURF.chain, slope: 720 }),
  surfRamp({ id: 'ring-slide-e', axis: 'z', span: [1150, 2400], top: [6950, 880], face: 1, angle: AP_SURF.chain, slope: 720 }),
  surfRamp({ id: 'ring-slide-s', axis: 'x', span: [5200, 6800], top: [2550, 680], face: 1, angle: AP_SURF.chain, slope: 720 }),
];

/** Shark tank and the weather-gadget gate on its roof. */
const weatherTower = ladderTower({ id: 'weather-tower', min: [7900, 0, 1200], max: [8200, 640, 1500], ladderFace: '-z', material: 'glossy-plastic' });
const sharkTank: BrushInput[] = [
  ...tank('shark-tank', [7600, 0, 2300], [8600, 320, 3100], ['landmark']),
  ...weatherTower.brushes,
  surfRamp({ id: 'shark-roof-curve', axis: 'z', span: [1510, 2250], top: [8110, 680], face: -1, angle: AP_SURF.gate, slope: 640 }),
];

/** Lunch café terrace (orb pickup) in the north-east corner of the plaza. */
const cafe: BrushInput[] = [
  decor({ id: 'cafe-awning', min: [8200, 220, 500], max: [8700, 236, 900], material: 'glossy-plastic' }),
  box({ id: 'cafe-counter', min: [8560, 0, 520], max: [8680, 48, 880], material: 'wood' }),
];

export const brushes: BrushInput[] = [
  ...boundary,
  ...floors,
  ...wallTanks,
  ...hall,
  ...sharkPool,
  ...fountain,
  ...filterHousing,
  ...flatQuarter,
  ...ringTank,
  ...sharkTank,
  ...cafe,
];

const ringLadder: LadderInput = { id: 'ring-tank-ladder', min: [5596, 0, 1368], max: [5600, 1104, 1432], facing: [-1, 0, 0] };

export const ladders: LadderInput[] = [clownfishTower.ladder, weatherTower.ladder, ringLadder];
