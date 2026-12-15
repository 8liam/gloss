import type { LevelInput } from '../../lib/contracts';
import { LAGOON_FLATTENER as F, LAGOON_HEIGHTS as H } from './lagoon-key.config';
import { eventTrigger, type TriggerInput, type Vec3 } from './lagoon-key.builders';
import {
  AQUARIUM,
  DOCK_GATE,
  EXIT_GATES,
  EXIT_TRIGGER,
  FAR_BEACH,
  ISLAND,
  LIGHTHOUSE,
  NORTH_PIER,
  PIER,
  SANDBAR,
  SOUTH_PIER,
  TURBINE,
  TURBINES,
  VENT,
  VENT_XS,
} from './lagoon-key.layout';

type EntityInput = LevelInput['entities'][number];

/** Yaw that faces +X, -Z and +Z (library yaw 0 faces -Z, growing to the left). */
const FACE_EAST = -90;
const FACE_NORTH = 0;
const FACE_SOUTH = 180;
const FACE_WEST = 90;

/** Reach triggers fire `trigger/entered` with their id; the event string just names the moment. */
const reach = (id: string, min: Vec3, max: Vec3): TriggerInput => eventTrigger(id, min, max, `${id}-reached`);

function respawns(): EntityInput[] {
  return [
    { type: 'spawn', id: 'spawn-hut', position: [-3500, 16, 2328], yaw: FACE_EAST },
    // Entity order is checkpoint order: checkpoints only advance forward.
    { type: 'checkpoint', id: 'cp-boardwalk-end', position: [-1500, 16, 2328], yaw: FACE_EAST, radius: 128 },
    { type: 'checkpoint', id: 'cp-dune-loop', position: [-1250, 8, 2600], yaw: FACE_EAST, radius: 64 },
    { type: 'checkpoint', id: 'cp-ridge-base', position: [2600, 8, 900], yaw: FACE_NORTH, radius: 128 },
    { type: 'checkpoint', id: 'cp-ridge-top', position: [2600, 520, 450], yaw: FACE_NORTH, radius: 128 },
    { type: 'checkpoint', id: 'cp-flats', position: [400, 8, 0], yaw: FACE_WEST, radius: 160 },
    { type: 'checkpoint', id: 'cp-lighthouse', position: [-2250, 8, -1700], yaw: FACE_WEST, radius: 160 },
    { type: 'checkpoint', id: 'cp-lamp-room', position: [-2600, 1032, -1860], yaw: FACE_WEST, radius: 96 },
    { type: 'checkpoint', id: 'cp-turbines', position: [1900, 520, -1200], yaw: FACE_EAST, radius: 128 },
    { type: 'checkpoint', id: 'cp-dock', position: [2600, 8, 2600], yaw: FACE_NORTH, radius: 64 },
    { type: 'checkpoint', id: 'cp-north-pier', position: [NORTH_PIER.x, 8, -3530], yaw: FACE_SOUTH, radius: 64 },
    { type: 'checkpoint', id: 'cp-south-pier', position: [SOUTH_PIER.x, 8, 3340], yaw: FACE_NORTH, radius: 64 },
    { type: 'checkpoint', id: 'cp-sandbar', position: [-1700, 8, 3150], yaw: FACE_NORTH, radius: 96 },
  ];
}

function npcs(): EntityInput[] {
  const top = H.lighthouseTop;
  return [
    { type: 'npc', id: 'npc-ada', position: [-3300, 8, 2420], yaw: FACE_WEST, characterId: 'ada', dialogueId: 'ada-wake-up' },
    { type: 'npc', id: 'npc-ada-lamp-room', position: [-2760, top, -1880], yaw: FACE_SOUTH, characterId: 'ada', dialogueId: 'ada-hub-idle' },
    {
      type: 'npc',
      id: 'npc-kite-owner',
      position: [-525, 0, 1100],
      yaw: FACE_SOUTH,
      characterId: 'citizen',
      dialogueId: 'lk-kite-owner',
      ambientId: 'lk-citizens',
    },
    { type: 'npc', id: 'npc-pier-regular', position: [NORTH_PIER.x - 140, 0, -2990], yaw: FACE_NORTH, characterId: 'citizen', ambientId: 'lk-citizens' },
    { type: 'npc', id: 'npc-ada-boardwalk', position: [-2250, 8, 2380], yaw: FACE_NORTH, characterId: 'ada' },
    { type: 'npc', id: 'npc-dash-dunes', position: [-1250, 0, 2740], yaw: FACE_NORTH, characterId: 'dash' },
    { type: 'npc', id: 'npc-mika-tank', position: [-3100, 0, AQUARIUM.maxZ + 90], yaw: FACE_NORTH, characterId: 'mika', dialogueId: 'mika-shop-idle' },
  ];
}

function deliveries(): EntityInput[] {
  const dropX = LIGHTHOUSE.maxX + 78;
  return [
    { type: 'orb-pickup', id: 'orb-first-pickup', position: [DOCK_GATE.x, 40, 2560], deliveryId: 'lk-first-orb', radius: 96 },
    { type: 'orb-dropoff', id: 'orb-first-dropoff', position: [dropX, 40, -2000], deliveryId: 'lk-first-orb', radius: 96 },
    { type: 'orb-pickup', id: 'orb-ferry-north-pickup', position: [NORTH_PIER.x, 40, -3500], deliveryId: 'lk-ferry-north', radius: 96 },
    { type: 'orb-dropoff', id: 'orb-ferry-north-dropoff', position: [dropX, 40, -2130], deliveryId: 'lk-ferry-north', radius: 96 },
    { type: 'orb-pickup', id: 'orb-ferry-south-pickup', position: [SOUTH_PIER.x, 40, 3300], deliveryId: 'lk-ferry-south', radius: 96 },
    { type: 'orb-dropoff', id: 'orb-ferry-south-dropoff', position: [dropX, 40, -1870], deliveryId: 'lk-ferry-south', radius: 96 },
  ];
}

function collectibles(): EntityInput[] {
  return [
    // Past the clock ledge on the lighthouse gallery: only the ladder gets here.
    { type: 'gadget', id: 'gadget-confident-clock', position: [-2690, H.lighthouseTop + 40, -1860], gadgetId: 'confident-clock' },
    // On the sandbar past the channel: only a running jump gets here.
    { type: 'fish', id: 'fish-glass-guppy', position: [-1700, 40, 3330], fishId: 'glass-guppy' },
  ];
}

function flatteners(): EntityInput[] {
  // Chapter 1+ only: the session filters these out before chapter 1 (the sim has no chapter gate).
  return [
    {
      type: 'flattener',
      id: 'flattener-far-beach-west',
      position: [FAR_BEACH.minX, F.hoverY, FAR_BEACH.minZ + 100],
      splineId: 'patrol-far-beach-west',
      speed: F.speed,
      aggroRadius: F.aggroRadius,
    },
    {
      type: 'flattener',
      id: 'flattener-far-beach-east',
      position: [FAR_BEACH.maxX - 700, F.hoverY, FAR_BEACH.minZ],
      splineId: 'patrol-far-beach-east',
      speed: F.speed,
      aggroRadius: F.aggroRadius,
    },
  ];
}

function sounds(): EntityInput[] {
  return [
    ...TURBINES.map((t): EntityInput => ({
      type: 'sound',
      id: `sound-turbine-${t.n}`,
      position: [t.x + TURBINE.halfTower, H.turbineDeck + 120, t.z],
      soundId: 'turbine-hum',
      radius: 900,
    })),
    ...VENT_XS.map((x, i): EntityInput => ({
      type: 'sound',
      id: `sound-filter-${i + 1}`,
      position: [x, H.ventLedge + 40, VENT.ledgeBackZ],
      soundId: 'filter-pump',
      radius: 400,
    })),
    { type: 'sound', id: 'sound-lighthouse-lamp', position: [-2600, H.lighthouseTop + 128, -2032], soundId: 'lighthouse-lamp', radius: 1200 },
    { type: 'sound', id: 'sound-aquarium', position: [-3100, 96, -2000], soundId: 'aquarium-bubbler', radius: 500 },
    { type: 'sound', id: 'sound-maglev', position: [3000, 336, 2720], soundId: 'maglev-hum', radius: 1400 },
    { type: 'sound', id: 'sound-dock-gate', position: [DOCK_GATE.x, 200, DOCK_GATE.z], soundId: 'dock-gate-chime', radius: 600 },
    { type: 'sound', id: 'sound-surf', position: [0, 0, 3600], soundId: 'surf-wash', radius: 3000 },
  ];
}

/** Water is visual: solid sand sits under the lagoon flats; the open sea below the slab respawns. */
function water(): EntityInput[] {
  return [
    { type: 'water', id: 'water-sea', position: [0, H.sea, 0], size: [16384, 16384] },
    { type: 'water', id: 'water-lagoon-flats', position: [-500, 1, -700], size: [3000, 1400] },
    { type: 'water', id: 'water-north-shallows', position: [-600, 1, -2600], size: [2400, 600] },
    { type: 'water', id: 'water-south-shallows', position: [-300, 1, 2760], size: [1800, 100] },
    { type: 'water', id: 'water-hub-aquarium', position: [-3100, AQUARIUM.height - 16, -2000], size: [380, 280] },
  ];
}

function props(): EntityInput[] {
  const dolphin = (id: string, position: Vec3, yaw: number): EntityInput => ({
    type: 'prop',
    id,
    position,
    propId: 'dolphin',
    rotation: [0, yaw, 0],
    scale: 1,
  });
  return [
    dolphin('dolphin-north', [1200, -8, -3500], 30),
    dolphin('dolphin-south', [-600, -8, 3500], 200),
    dolphin('dolphin-east', [4500, -8, 400], 110),
    { type: 'prop', id: 'kite-escaped', position: [300, 640, 1800], propId: 'kite', rotation: [0, 45, 20], scale: 1.5 },
    { type: 'prop', id: 'crt-stack', position: [-2560, H.lighthouseTop, -1930], propId: 'crt-stack', rotation: [0, 0, 0], scale: 1 },
    { type: 'prop', id: 'orb-shelf', position: [-2330, 0, -2240], propId: 'orb-shelf', rotation: [0, 90, 0], scale: 1 },
  ];
}

function triggers(): TriggerInput[] {
  const vents = VENT_XS.map((x, i) =>
    reach(`lk-filter-${i + 1}`, [x - VENT.halfOpening + 8, H.ventLedge, VENT.ledgeBackZ + 10], [x + VENT.halfOpening - 8, H.ventRoof - 16, VENT.frontZ - 10]),
  );
  const turbines = TURBINES.map((t) =>
    reach(
      `lk-turbine-${t.n}-top`,
      [t.x - TURBINE.halfTower, H.turbineDeck, t.z - TURBINE.deckHalfZ],
      [t.x + TURBINE.deckEast, H.turbineDeck + 148, t.z + TURBINE.deckHalfZ],
    ),
  );
  const exits = EXIT_GATES.map(
    (g): TriggerInput => ({
      id: `exit-${g.area}`,
      kind: 'area-exit',
      targetArea: g.area,
      min: [g.x - PIER.halfWidth, H.sand, EXIT_TRIGGER.minZ],
      max: [g.x + PIER.halfWidth, EXIT_TRIGGER.height, EXIT_TRIGGER.maxZ],
    }),
  );
  return [
    reach('lk-dock-gate', [DOCK_GATE.x - DOCK_GATE.halfWidth, H.sand, DOCK_GATE.z - 40], [DOCK_GATE.x + DOCK_GATE.halfWidth, DOCK_GATE.height, DOCK_GATE.z + 40]),
    eventTrigger('lk-lighthouse-door', [LIGHTHOUSE.maxX, H.sand, -2064], [LIGHTHOUSE.maxX + 108, 160, -1936], 'talk:ada-clarity-news'),
    ...vents,
    reach('lk-kite-dune-1', [-370, H.kiteFloor, 1200], [-130, 400, 1500]),
    reach('lk-kite-dune-2', [180, H.kiteFloor, 1650], [420, 400, 1950]),
    reach('lk-kite-landing', [500, H.sand, 2100], [650, 128, 2250]),
    ...turbines,
    // Lighthouse gallery strip where the ladder tops out, 1024u up: only the ladder reaches it.
    reach('lk-confident-clock-ledge', [LIGHTHOUSE.minX, H.lighthouseTop, LIGHTHOUSE.maxZ - 96], [LIGHTHOUSE.maxX, H.lighthouseTop + 128, LIGHTHOUSE.maxZ]),
    // Sandbar across a 128u channel: only a running jump clears it.
    reach('lk-glass-guppy-sandbar', [SANDBAR.minX, H.sand, SANDBAR.minZ], [SANDBAR.maxX, 128, SANDBAR.minZ + 116]),
    ...exits,
    // Open sea: the respawn volume starts just under the drawn surface. Nothing walkable sits below y 0.
    { id: 'sea', kind: 'water', min: [ISLAND.minX - 4096, H.killPlane, ISLAND.minZ - 4096], max: [ISLAND.maxX + 4096, H.seaTrigger, ISLAND.maxZ + 4096] },
  ];
}

export function lagoonEntities(): EntityInput[] {
  return [...respawns(), ...npcs(), ...deliveries(), ...collectibles(), ...flatteners(), ...sounds(), ...water(), ...props()];
}

export function lagoonTriggers(): TriggerInput[] {
  return triggers();
}
