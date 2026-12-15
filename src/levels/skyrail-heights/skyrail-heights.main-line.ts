import { box, building, bubbleTrail, decor, foot, ladder, slab, streakX, type BrushInput, type LadderInput } from './skyrail-heights.builders';
import { PLAZA_FOUNTAIN as FOUNTAIN, PLAZA_WEAVE as WEAVE, ROOF as R, SPAN as S } from './skyrail-heights.layout';

/**
 * The main line: station roof, two glass office roofs, the rooftop garden,
 * two water tanks, the west service tower, the maglev deck, the antenna
 * farm and the turbine plaza. Every step down is a 96-192u drop over a
 * 128-192u gap, sized from the drop so any hop that leaves one roof at
 * the speed the line carries there lands on the next.
 */

const MAIN_Z: readonly [number, number] = [-384, 384];

function mainRoofs(): BrushInput[] {
  return [
    building('station', S.station, MAIN_Z, R.station, 'glass', ['landmark']),
    building('glass-office-1', S.glassOffice1, [-320, 320], R.glassOffice1, 'glass'),
    building('glass-office-2', S.glassOffice2, [-320, 320], R.glassOffice2, 'glass'),
    building('garden-roof', S.garden, [-448, 448], R.garden, 'concrete'),
    building('tank-1', S.tank1, [-224, 224], R.tank1, 'metal', ['landmark']),
    building('tank-2', S.tank2, [-256, 256], R.tank2, 'metal', ['landmark']),
    building('west-tower', S.westTower, [-256, 256], R.rail, 'concrete', ['landmark']),
    slab('rail-deck', S.rail, [-128, 128], R.rail, 'concrete', ['route']),
    building('antenna-farm', S.antennaFarm, [-512, 512], R.antennaFarm, 'tile'),
    building('turbine-plaza', S.turbinePlaza, [-1024, 1024], R.turbinePlaza, 'tile'),
  ];
}

/** The plaza fountain: a solid landmark on the old straight line, so the last stretch bends round it. */
function plazaFountain(): BrushInput[] {
  const top = R.turbinePlaza + FOUNTAIN.height;
  return [
    box('plaza-fountain', [FOUNTAIN.x[0], R.turbinePlaza, FOUNTAIN.z[0]], [FOUNTAIN.x[1], top, FOUNTAIN.z[1]], 'glossy-plastic', { tags: ['landmark'] }),
    decor('plaza-fountain-spout', [FOUNTAIN.x[0] + 40, top, FOUNTAIN.z[0] + 80], [FOUNTAIN.x[1] - 40, top + 96, FOUNTAIN.z[1] - 80], 'glass', ['landmark']),
  ];
}

/** Silhouettes and furniture beside the line: never on it. */
function mainDressing(): BrushInput[] {
  return [
    // Station canopy (a glass gull-wing roof over the arrival deck).
    decor('station-canopy', [-560, R.station + 192, -360], [320, R.station + 208, 360], 'glass', ['landmark']),
    box('station-bench', [-200, R.station, 280], [40, R.station + 20, 340], 'glossy-plastic'),
    // Glass office roof lights: low glass pyramids off the line.
    box('office-1-skylight', [1300, R.glassOffice1, 180], [1700, R.glassOffice1 + 40, 300], 'glass'),
    box('office-2-skylight', [2600, R.glassOffice2, -300], [3000, R.glassOffice2 + 40, -180], 'glass'),
    // Rooftop garden beds and a pergola.
    box('garden-bed-1', [3700, R.garden, 240], [4100, R.garden + 24, 420], 'grass'),
    box('garden-bed-2', [4200, R.garden, -420], [4600, R.garden + 24, -240], 'grass'),
    decor('garden-tomatoes', [3720, R.garden + 24, 260], [4080, R.garden + 64, 400], 'foliage'),
    decor('garden-pergola', [3900, R.garden + 128, -200], [4300, R.garden + 140, 200], 'wood'),
    // Water tank hoops and caps.
    decor('tank-1-hoop', [4920, R.tank1 - 96, -232], [5384, R.tank1 - 80, 232], 'chrome'),
    decor('tank-2-hoop', [5528, R.tank2 - 96, -264], [6184, R.tank2 - 80, 264], 'chrome'),
    // Maglev pylons under the deck and the stalled train on the north track.
    ...[6800, 7600, 8400, 9200].map((x) => decor(`rail-pylon-${x}`, [x - 48, 0, -64], [x + 48, R.rail - 32, 64], 'concrete')),
    slab('rail-deck-north', S.rail, [192, 448], R.rail, 'concrete'),
    box('maglev-train', [6800, R.rail, 208], [9200, R.rail + 144, 432], 'glossy-plastic', { tags: ['landmark'] }),
    decor('maglev-train-glazing', [6800, R.rail + 80, 204], [9200, R.rail + 120, 436], 'glass', ['landmark']),
    // Antenna farm masts (decor) and the turbine plaza broadcast screen frame.
    ...[10100, 10500, 10800].map((x, i) =>
      decor(`farm-antenna-${i}`, [x - 8, R.antennaFarm, 400], [x + 8, R.antennaFarm + 320 + i * 64, 416], 'chrome', ['landmark']),
    ),
    decor('plain-screen', [12040, R.turbinePlaza + 96, -620], [12056, R.turbinePlaza + 352, -220], 'screen', ['landmark']),
  ];
}

/** Bubble trail and gloss streaks along the line. */
function wayfinding(): BrushInput[] {
  return [
    ...bubbleTrail('bubbles-main', [
      foot(480, R.station, 0),
      foot(1100, R.glassOffice1, 0),
      foot(2380, R.glassOffice2, 0),
      foot(3700, R.garden, 0),
      foot(5100, R.tank1, 0),
      foot(5900, R.tank2, 0),
      foot(6600, R.rail, 0),
      foot(7800, R.rail, 0),
      foot(9000, R.rail, 0),
      foot(10000, R.antennaFarm, 0),
      foot(11300, R.turbinePlaza, 0),
      foot(WEAVE.apex[0], R.turbinePlaza, WEAVE.apex[1]),
    ]),
    streakX('streak-station', [200, 760], 0, R.station),
    streakX('streak-office-1', [980, 2040], 0, R.glassOffice1),
    streakX('streak-office-2', [2260, 3320], 0, R.glassOffice2),
    streakX('streak-garden', [3540, 4730], 0, R.garden),
    streakX('streak-rail', [6440, 9590], 0, R.rail),
  ];
}

export function mainLineBrushes(): BrushInput[] {
  return [...mainRoofs(), ...plazaFountain(), ...mainDressing(), ...wayfinding()];
}

export function mainLineLadders(): LadderInput[] {
  // West face of the service tower, facing west, 16u past the deck.
  return [ladder('west-tower-ladder', [S.westTower[0] - 4, R.tank2, -48], [S.westTower[0], R.rail + 16, 48], [-1, 0, 0])];
}
