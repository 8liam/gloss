import type { LevelInput } from '../../lib/contracts';
import { foot } from './skyrail-heights.builders';
import { SKYRAIL_FLATTENERS as FL } from './skyrail-heights.config';
import { EXIT_EAST_Z, FINISH_X, PLAZA_FOUNTAIN, ROOF as R, SPAN as S } from './skyrail-heights.layout';
import { ANTENNA_POINTS, FAST_LINE_POINTS, ITEM_SPOTS, RELAY_POINTS, SPRINT_POINTS, TURBINE_LINE_POINTS, VENTS_POINTS } from './skyrail-heights.splines';

type EntityInput = LevelInput['entities'][number];
type TriggerInput = NonNullable<LevelInput['triggers']>[number];
type SplineInput = NonNullable<LevelInput['splines']>[number];

const P = R.turbinePlaza;
const F = R.antennaFarm;
/** Yaw that faces +X (east, down the line). Library yaw grows to the left. */
const EAST = -90;
const WEST = 90;
const NORTH = 180;
/** sh-arrival ends this far west of the finish, outside the 128u finish gate. */
const ARRIVAL_GATE_CLEARANCE = 144;
/** Rail Flattener patrol line, beside the deck's south edge: its aggro reaches past z = 0. */
const RAIL_PATROL_Z = -160;

/**
 * Checkpoints only advance in entity order, so main-line checkpoints come
 * first, then side-content checkpoints in walkthrough order. Side ones are
 * small and sit off every other line.
 */
function checkpoints(): EntityInput[] {
  const main = (id: string, x: number, top: number): EntityInput => ({ type: 'checkpoint', id, position: foot(x, top, 0), yaw: EAST, radius: 128 });
  const side = (id: string, position: EntityInput['position'], yaw: number): EntityInput => ({ type: 'checkpoint', id, position, yaw, radius: 64 });
  return [
    main('cp-glass-office-2', 2700, R.glassOffice2),
    main('cp-garden', 4100, R.garden),
    main('cp-tank-2', 5800, R.tank2),
    main('cp-rail-west', 6600, R.rail),
    main('cp-rail-east', 9200, R.rail),
    main('cp-antenna-farm', 10400, F),
    main('cp-turbine-plaza', 11400, P),
    side('cp-turbine-line', TURBINE_LINE_POINTS[0] ?? foot(11800, P, 700), NORTH),
    side('cp-relay', RELAY_POINTS[0] ?? foot(11440, P, -130), 0),
    side('cp-antenna', ANTENNA_POINTS[0] ?? foot(10010, F, -300), EAST),
    side('cp-vents', VENTS_POINTS[0] ?? foot(9900, F, 768), EAST),
    side('cp-koi', foot(11480, P, -700), WEST),
    side('cp-sprint', SPRINT_POINTS[0] ?? foot(9520, R.rail, -480), NORTH),
  ];
}

function npcs(): EntityInput[] {
  return [
    { type: 'npc', id: 'npc-plain-screen', position: [12000, P, -420], yaw: WEST, characterId: 'plain', dialogueId: 'plain-skyrail-broadcast' },
    {
      type: 'npc',
      id: 'npc-dash-skyrail',
      position: [9440, R.rail, -560],
      yaw: NORTH,
      characterId: 'dash',
      dialogueId: 'dash-taunt-skyrail',
    },
    { type: 'npc', id: 'npc-ada-antenna', position: [9990, F, -430], yaw: EAST, characterId: 'ada' },
    { type: 'npc', id: 'npc-mika-koi', position: [11540, P, -760], yaw: WEST, characterId: 'mika' },
    { type: 'npc', id: 'npc-commuter', position: [11380, P, -180], yaw: 0, characterId: 'citizen', ambientId: 'sh-citizens' },
    { type: 'npc', id: 'npc-tomato-grower', position: [11920, P, 620], yaw: WEST, characterId: 'citizen', ambientId: 'sh-citizens' },
    { type: 'npc', id: 'npc-station-regular', position: [-300, R.station, 300], yaw: EAST, characterId: 'citizen', ambientId: 'sh-citizens' },
    { type: 'npc', id: 'npc-garden-sitter', position: [4400, R.garden, -300], yaw: 0, characterId: 'citizen', ambientId: 'sh-citizens' },
  ];
}

function deliveries(): EntityInput[] {
  const relayEnd = RELAY_POINTS[RELAY_POINTS.length - 1] ?? foot(11600, R.relay3, -2300);
  const antennaEnd = ANTENNA_POINTS[ANTENNA_POINTS.length - 1] ?? foot(10296, R.antennaTop, -304);
  return [
    { type: 'orb-pickup', id: 'orb-relay-pickup', position: [11550, P + 36, -660], deliveryId: 'sh-rooftop-relay', radius: 64 },
    { type: 'orb-dropoff', id: 'orb-relay-dropoff', position: [relayEnd[0], R.relay3 + 36, relayEnd[2]], deliveryId: 'sh-rooftop-relay', radius: 64 },
    { type: 'orb-pickup', id: 'orb-antenna-pickup', position: [10080, F + 36, -304], deliveryId: 'sh-antenna-orb', radius: 64 },
    { type: 'orb-dropoff', id: 'orb-antenna-dropoff', position: [antennaEnd[0], R.antennaTop + 36, antennaEnd[2]], deliveryId: 'sh-antenna-orb', radius: 64 },
  ];
}

function collectibles(): EntityInput[] {
  return [
    { type: 'wallpaper', id: 'wallpaper-turbine-sunset', position: [...ITEM_SPOTS.wallpaper], wallpaperId: 'turbine-sunset' },
    { type: 'gadget', id: 'gadget-mood-meter', position: [...ITEM_SPOTS.gadget], gadgetId: 'mood-meter' },
    { type: 'fish', id: 'fish-gradient-koi', position: [...ITEM_SPOTS.fish], fishId: 'gradient-koi' },
  ];
}

/**
 * Flatteners patrol beside the line: a runner who keeps hopping passes them, one who stops gets found.
 * The rail Flattener's aggro covers the deck's z = 0 line.
 */
function flatteners(): EntityInput[] {
  return [
    { type: 'flattener', id: 'flattener-rail', position: [8600, R.rail + 76, RAIL_PATROL_Z], splineId: 'patrol-rail', speed: FL.railSpeed, aggroRadius: FL.railAggro },
    { type: 'flattener', id: 'flattener-farm', position: [10300, F + 48, 280], splineId: 'patrol-farm', speed: FL.roofSpeed, aggroRadius: FL.roofAggro },
    { type: 'flattener', id: 'flattener-vents', position: [10300, 1150, 960], splineId: 'patrol-vents', speed: FL.ventsSpeed, aggroRadius: FL.ventsAggro },
    { type: 'flattener', id: 'flattener-plaza', position: [11250, P + 48, 300], splineId: 'patrol-plaza', speed: FL.roofSpeed, aggroRadius: FL.roofAggro },
  ];
}

export const PATROL_SPLINES: readonly SplineInput[] = [
  { id: 'patrol-rail', points: [[8600, R.rail + 76, RAIL_PATROL_Z], [9200, R.rail + 76, RAIL_PATROL_Z]] },
  {
    id: 'patrol-farm',
    closed: true,
    points: [
      [10300, F + 48, 280],
      [10900, F + 48, 280],
      [10900, F + 48, 420],
      [10300, F + 48, 420],
    ],
  },
  { id: 'patrol-vents', points: [[10300, 1150, 960], [10800, 1150, 960]] },
  { id: 'patrol-plaza', points: [[11250, P + 48, 300], [11650, P + 48, 300]] },
];

/** One sound per landmark machine. */
function sounds(): EntityInput[] {
  return [
    { type: 'sound', id: 'sound-station-chime', position: [-200, R.station + 160, 0], soundId: 'sh-station-chime', radius: 900 },
    { type: 'sound', id: 'sound-water-tanks', position: [5300, R.tank1, 0], soundId: 'sh-tank-gurgle', radius: 700 },
    { type: 'sound', id: 'sound-maglev-hum', position: [8000, R.rail + 72, 320], soundId: 'sh-maglev-hum-b-flat', radius: 1600 },
    { type: 'sound', id: 'sound-antenna-buzz', position: [10296, R.antennaTop, -304], soundId: 'sh-antenna-buzz', radius: 1000 },
    { type: 'sound', id: 'sound-turbine-whir', position: [11800, R.turbineHub + 650, 2700], soundId: 'sh-turbine-whir', radius: 1400 },
    { type: 'sound', id: 'sound-plain-broadcast', position: [12048, P + 220, -420], soundId: 'sh-plain-broadcast', radius: 900 },
    { type: 'sound', id: 'sound-mood-vents', position: [10600, 1072, 768], soundId: 'sh-vent-hum', radius: 600 },
  ];
}

/** Visual water: the koi pond, and the rooftop garden's reflecting pool (over solid roof). */
function water(): EntityInput[] {
  return [
    { type: 'water', id: 'water-koi-pond', position: [10670, R.koiDeck + 2, -1110], size: [180, 140] },
    { type: 'water', id: 'water-garden-pool', position: [4400, R.garden + 1, 300], size: [360, 160] },
  ];
}

export function levelEntities(): EntityInput[] {
  return [
    { type: 'spawn', id: 'spawn', position: FAST_LINE_POINTS[0] ?? foot(0, R.station, 0), yaw: EAST },
    ...checkpoints(),
    ...npcs(),
    ...deliveries(),
    ...collectibles(),
    ...flatteners(),
    ...sounds(),
    ...water(),
  ];
}

export function levelTriggers(): TriggerInput[] {
  return [
    // Arriving at Plain's plaza at the end of the run. It sits across the fountain bend, before the
    // finish gate (ROUTE_FINISH_RADIUS round FINISH_X): main-skyrail-run needs the reach before the finish.
    {
      id: 'sh-arrival',
      kind: 'event',
      event: 'sh-arrival',
      min: [PLAZA_FOUNTAIN.x[0], P, -512],
      max: [FINISH_X - ARRIVAL_GATE_CLEARANCE, P + 200, 512],
    },
    { id: 'sh-gradient-koi-ledge', kind: 'event', event: 'sh-gradient-koi-ledge', min: [10500, R.koiDeck, -1280], max: [10848, R.koiDeck + 128, -1000] },
    { id: 'sh-exit-west', kind: 'area-exit', targetArea: 'lagoon-key', min: [S.station[0], R.station, -384], max: [S.station[0] + 128, R.station + 200, 384] },
    // North-east corner of the plaza, clear of the runout past the finish (a fast finish carries Wren east, then south).
    {
      id: 'sh-exit-east',
      kind: 'area-exit',
      targetArea: 'lagoon-key',
      min: [S.turbinePlaza[1] - 128, P, EXIT_EAST_Z[0]],
      max: [S.turbinePlaza[1], P + 200, EXIT_EAST_Z[1]],
    },
  ];
}

