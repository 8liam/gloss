import { LAGOON_DUNE, LAGOON_HEIGHTS as H, LAGOON_LADDER } from './lagoon-key.config';
import {
  AQUARIUM,
  BOARDWALK,
  DOCK_GATE,
  DUNE,
  DUNE_XS,
  EXIT_GATES,
  HUT,
  ISLAND,
  LAMP_ROOM,
  LIGHTHOUSE,
  LIGHTHOUSE_LADDER_X,
  LOG,
  LOG_XS,
  NORTH_PIER,
  PIER,
  RIDGE,
  RIDGE_LADDER_SOUTH,
  RIDGE_LADDER_WEST,
  SANDBAR,
  SOUTH_PIER,
  SURF_DUNE,
  TURBINE,
  TURBINES,
  VENT,
  VENT_XS,
} from './lagoon-key.layout';
import { box, decor, duneCrest, ladder, obb, type BrushInput, type LadderInput } from './lagoon-key.builders';

const { depth: LADDER_DEPTH, overrun: LADDER_OVERRUN, halfWidth: LADDER_HALF_WIDTH } = LAGOON_LADDER;

function ground(): BrushInput[] {
  return [
    box([ISLAND.minX, H.slabBottom, ISLAND.minZ], [ISLAND.maxX, H.sand, ISLAND.maxZ], 'sand', { id: 'island-slab' }),
    box([SANDBAR.minX, H.slabBottom, SANDBAR.minZ], [SANDBAR.maxX, H.sand, SANDBAR.maxZ], 'sand', { id: 'guppy-sandbar' }),
  ];
}

function hutAndBoardwalk(): BrushInput[] {
  return [
    box([HUT.minX, H.sand, HUT.minZ], [HUT.maxX, HUT.height, HUT.maxZ], 'wood', { id: 'wren-hut', tags: ['landmark'] }),
    decor([HUT.minX - 32, HUT.height, HUT.minZ - 32], [HUT.maxX + 32, HUT.height + 48, HUT.maxZ + 32], 'glossy-plastic', ['roof']),
    box([BOARDWALK.minX, H.sand, BOARDWALK.minZ], [BOARDWALK.maxX, H.boardwalk, BOARDWALK.maxZ], 'wood', {
      id: 'boardwalk',
      tags: ['route'],
    }),
    // Rope rail posts along the seaward side: decor only, so the line stays open.
    ...[-3400, -3000, -2600, -2200, -1800].map((x) =>
      decor([x - 8, H.boardwalk, BOARDWALK.maxZ - 16], [x + 8, H.boardwalk + 48, BOARDWALK.maxZ], 'wood', ['rail']),
    ),
    ...LOG_XS.map((x, i) =>
      box([x, H.boardwalk, LOG.minZ], [x + LOG.thickness, H.log, LOG.maxZ], 'wood', { id: `driftwood-log-${i + 1}`, tags: ['route'] }),
    ),
  ];
}

/** A filter vent: a 64u ledge in a three-sided housing, opening toward the boardwalk. */
function vent(x: number, n: number): BrushInput[] {
  const inner = VENT.halfOpening;
  const outer = inner + VENT.wall;
  return [
    box([x - inner, H.sand, VENT.ledgeBackZ], [x + inner, H.ventLedge, VENT.frontZ], 'concrete', { id: `filter-${n}-ledge` }),
    box([x - outer, H.sand, VENT.backZ], [x + outer, H.ventTop, VENT.ledgeBackZ], 'glossy-plastic', { id: `filter-${n}-back` }),
    box([x - outer, H.sand, VENT.ledgeBackZ], [x - inner, H.ventTop, VENT.frontZ], 'glossy-plastic', { id: `filter-${n}-west` }),
    box([x + inner, H.sand, VENT.ledgeBackZ], [x + outer, H.ventTop, VENT.frontZ], 'glossy-plastic', { id: `filter-${n}-east` }),
    box([x - outer, H.ventRoof, VENT.ledgeBackZ], [x + outer, H.ventTop, VENT.frontZ], 'glossy-plastic', {
      id: `filter-${n}-roof`,
      tags: ['landmark'],
    }),
    decor([x - 40, H.ventLedge, VENT.ledgeBackZ], [x + 40, H.ventLedge + 80, VENT.ledgeBackZ + 8], 'chrome', ['filter-grille']),
  ];
}

function dunes(): BrushInput[] {
  return DUNE_XS.map((x, i) => duneCrest(`dune-crest-${i + 1}`, x, DUNE.minZ, DUNE.maxZ, LAGOON_DUNE));
}

function ridge(): BrushInput[] {
  return [
    box([RIDGE.minX, H.sand, RIDGE.minZ], [RIDGE.maxX, H.ridge - 16, RIDGE.maxZ], 'concrete', { id: 'ridge-cliff' }),
    box([RIDGE.minX, H.ridge - 16, RIDGE.minZ], [RIDGE.maxX, H.ridge, RIDGE.maxZ], 'grass', { id: 'ridge-top', tags: ['route'] }),
    obb(
      [SURF_DUNE.centerX, SURF_DUNE.centerY, SURF_DUNE.centerZ],
      [SURF_DUNE.halfX, SURF_DUNE.halfY, SURF_DUNE.halfZ],
      [-SURF_DUNE.angle, 0, 0],
      'sand',
      { id: 'surf-dune', tags: ['surf', 'route', 'landmark'] },
    ),
  ];
}

function ridgeLadders(): LadderInput[] {
  const s = RIDGE_LADDER_SOUTH;
  const w = RIDGE_LADDER_WEST;
  const top = H.ridge + LADDER_OVERRUN;
  return [
    ladder('ridge-ladder-south', [s.x - LADDER_HALF_WIDTH, H.sand, s.z], [s.x + LADDER_HALF_WIDTH, top, s.z + LADDER_DEPTH], [0, 0, 1]),
    ladder('ridge-ladder-west', [w.x - LADDER_DEPTH, H.sand, w.z - LADDER_HALF_WIDTH], [w.x, top, w.z + LADDER_HALF_WIDTH], [-1, 0, 0]),
  ];
}

/** A wind turbine: tower, deck flush with the ladder face, nacelle and three decor blades. */
function turbine(t: (typeof TURBINES)[number]): { brushes: BrushInput[]; ladder: LadderInput } {
  const h = TURBINE.halfTower;
  const deckTop = H.turbineDeck;
  const hub: [number, number, number] = [t.x + h + 48, deckTop + 160, t.z];
  const blade = (roll: number): BrushInput =>
    obb([hub[0] + 24, hub[1], hub[2]], [8, 220, 20], [0, 90, roll], 'glossy-plastic', { solid: false, tags: ['turbine-blade'] });
  return {
    brushes: [
      box([t.x - h, H.ridge, t.z - h], [t.x + h, deckTop, t.z + h], 'glossy-plastic', { id: `turbine-${t.n}-tower`, tags: ['landmark'] }),
      box([t.x - h, deckTop - 16, t.z - TURBINE.deckHalfZ], [t.x + TURBINE.deckEast, deckTop, t.z + TURBINE.deckHalfZ], 'metal', {
        id: `turbine-${t.n}-deck`,
      }),
      decor([t.x - 48, deckTop, t.z - 48], [t.x + h + 48, deckTop + 112, t.z + 48], 'glossy-plastic', ['nacelle']),
      decor([t.x + 16, deckTop + 24, t.z - 24], [t.x + 64, deckTop + 72, t.z + 24], 'rubber', ['big-green-button']),
      blade(0),
      blade(120),
      blade(240),
    ],
    ladder: ladder(
      `turbine-${t.n}-ladder`,
      [t.x - h - LADDER_DEPTH, H.ridge, t.z - LADDER_HALF_WIDTH],
      [t.x - h, deckTop + LADDER_OVERRUN, t.z + LADDER_HALF_WIDTH],
      [-1, 0, 0],
    ),
  };
}

function lighthouse(): BrushInput[] {
  const L = LIGHTHOUSE;
  const top = H.lighthouseTop;
  const stripe = (y: number): BrushInput => decor([L.minX - 4, y, L.minZ - 4], [L.maxX + 4, y + 96, L.maxZ + 4], 'glossy-plastic', ['stripe']);
  return [
    box([L.minX, H.sand, L.minZ], [L.maxX, top, L.maxZ], 'glossy-plastic', { id: 'lighthouse-tower', tags: ['landmark'] }),
    stripe(256),
    stripe(640),
    box([LAMP_ROOM.minX, top, LAMP_ROOM.minZ], [LAMP_ROOM.maxX, top + LAMP_ROOM.height, LAMP_ROOM.maxZ], 'glass', {
      id: 'lamp-room',
      tags: ['landmark'],
    }),
    decor([LAMP_ROOM.minX - 32, top + LAMP_ROOM.height, LAMP_ROOM.minZ - 32], [LAMP_ROOM.maxX + 32, top + LAMP_ROOM.height + 64, LAMP_ROOM.maxZ + 32], 'chrome', ['lamp-cap']),
    decor([L.maxX, H.sand, -2048], [L.maxX + 8, 128, -1952], 'glass', ['door']),
    // Gallery rail on three sides; the south side stays open for the ladder.
    decor([L.minX, top, L.minZ], [L.maxX, top + 40, L.minZ + 8], 'chrome', ['rail']),
    decor([L.minX, top, L.minZ], [L.minX + 8, top + 40, L.maxZ], 'chrome', ['rail']),
    decor([L.maxX - 8, top, L.minZ], [L.maxX, top + 40, L.maxZ], 'chrome', ['rail']),
  ];
}

function lighthouseLadder(): LadderInput {
  const x = LIGHTHOUSE_LADDER_X;
  const z = LIGHTHOUSE.maxZ;
  return ladder('lighthouse-ladder', [x - LADDER_HALF_WIDTH, H.sand, z], [x + LADDER_HALF_WIDTH, H.lighthouseTop + LADDER_OVERRUN, z + LADDER_DEPTH], [0, 0, 1]);
}

function aquarium(): BrushInput[] {
  const A = AQUARIUM;
  return [
    box([A.minX, H.sand, A.minZ], [A.maxX, A.height, A.maxZ], 'glass', { id: 'hub-aquarium', tags: ['hub-aquarium', 'landmark'] }),
    decor([A.minX - 16, A.height, A.minZ - 16], [A.maxX + 16, A.height + 24, A.maxZ + 16], 'chrome', ['tank-rim']),
  ];
}

function pier(id: string, x: number, fromZ: number, toZ: number): BrushInput {
  const [minZ, maxZ] = fromZ < toZ ? [fromZ, toZ] : [toZ, fromZ];
  return box([x - PIER.halfWidth, H.sand - PIER.deck, minZ], [x + PIER.halfWidth, H.sand, maxZ], 'wood', { id, tags: ['pier'] });
}

function docks(): BrushInput[] {
  const g = DOCK_GATE;
  const gates = EXIT_GATES.flatMap((gate) => [
    pier(`exit-pier-${gate.area}`, gate.x, ISLAND.maxZ, PIER.endZ),
    decor([gate.x - gate.width, H.sand, 3400], [gate.x - gate.width + 24, gate.height, 3440], gate.material, ['exit-gate', gate.area]),
    decor([gate.x + gate.width - 24, H.sand, 3400], [gate.x + gate.width, gate.height, 3440], gate.material, ['exit-gate', gate.area]),
    decor([gate.x - gate.width, gate.height - 32, 3400], [gate.x + gate.width, gate.height, 3440], gate.material, ['exit-gate', gate.area]),
  ]);
  return [
    box([g.x - g.halfWidth - g.pillar, H.sand, g.z - 40], [g.x - g.halfWidth, g.height, g.z + 40], 'chrome', { id: 'dock-gate-west', tags: ['landmark'] }),
    box([g.x + g.halfWidth, H.sand, g.z - 40], [g.x + g.halfWidth + g.pillar, g.height, g.z + 40], 'chrome', { id: 'dock-gate-east', tags: ['landmark'] }),
    decor([g.x - g.halfWidth - g.pillar, g.height, g.z - 40], [g.x + g.halfWidth + g.pillar, g.height + 48, g.z + 40], 'glass', ['dock-gate-lintel']),
    // Maglev rail on stilts heading out over the bay.
    decor([2100, 320, 2700], [3900, 352, 2740], 'chrome', ['maglev-rail']),
    ...[2200, 2800, 3400].map((x) => decor([x - 16, H.sand, 2704], [x + 16, 320, 2736], 'chrome', ['maglev-stilt'])),
    ...gates,
    pier('north-pier', NORTH_PIER.x, ISLAND.minZ, NORTH_PIER.endZ),
    pier('south-pier', SOUTH_PIER.x, ISLAND.maxZ, SOUTH_PIER.endZ),
  ];
}

/** Palms and kites: decor silhouettes for the dunes and shore. */
function scenery(): BrushInput[] {
  const palm = (x: number, z: number): BrushInput[] => [
    decor([x - 12, H.sand, z - 12], [x + 12, 320, z + 12], 'wood', ['palm-trunk']),
    decor([x - 96, 300, z - 96], [x + 96, 340, z + 96], 'foliage', ['palm-crown']),
  ];
  const kite = (x: number, y: number, z: number): BrushInput =>
    obb([x, y, z], [48, 64, 4], [0, 30, 45], 'glossy-plastic', { solid: false, tags: ['kite'] });
  return [
    ...palm(-3500, 1900),
    ...palm(-1700, 2700),
    ...palm(-3500, -1300),
    ...palm(1300, 2750),
    ...palm(-600, -2800),
    kite(-250, 520, 1350),
    kite(300, 600, 1800),
    kite(700, 480, 2400),
  ];
}

export function lagoonBrushes(): BrushInput[] {
  return [
    ...ground(),
    ...hutAndBoardwalk(),
    ...VENT_XS.flatMap((x, i) => vent(x, i + 1)),
    ...dunes(),
    ...ridge(),
    ...TURBINES.flatMap((t) => turbine(t).brushes),
    ...lighthouse(),
    ...aquarium(),
    ...docks(),
    ...scenery(),
  ];
}

export function lagoonLadders(): LadderInput[] {
  return [...ridgeLadders(), ...TURBINES.map((t) => turbine(t).ladder), lighthouseLadder()];
}
