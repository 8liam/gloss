import { box, building, bubbleTrail, decor, foot, ladder, ramp, slab, streakZ, type BrushInput, type LadderInput } from './skyrail-heights.builders';
import { ROOF as R, SPAN as S } from './skyrail-heights.layout';

/**
 * Side content around the two flattened east roofs. Each excursion leaves
 * the turbine plaza or the antenna farm and comes back by a drop or a
 * ladder, so the walkthrough can chain them:
 *
 * - Turbine line (north): two ramps up to the turbine hub. Route skill.
 * - Rooftop relay (south): three roofs, two gaps, return ramps. Bhop.
 * - Mood-meter vents: vent caps down from the farm to the plaza, with a
 *   Flattener that outruns a walker. Bhop.
 * - Farm ramp: back up from the plaza to the farm.
 * - Antenna boost: maintenance ladder up the tallest mast. Ladder.
 * - Koi pond: a deck in a notch between two towers, reached only by a
 *   jump that hooks round a tower corner in mid-air. Air-strafe.
 * - Sprint platform: east end of the maglev deck, up the koi-return tower.
 */

/**
 * A ramp's high end stops this far short of the roof it meets, and this far
 * below it: a high end flush with the roof's face leaves a seam that freezes
 * a hull crossing it.
 */
const RAMP_SEAM = { gap: 4, drop: 1 } as const;

/** Turbine line: plaza (1024) -> ramp -> landing roof (1280) -> ramp -> hub (1472). Lane x 11700..11900. */
function turbine(): BrushInput[] {
  const lane: readonly [number, number] = [11700, 11900];
  return [
    ramp('turbine-ramp-1', 'z', 900, 1500 - RAMP_SEAM.gap, R.turbinePlaza, R.turbineLanding - RAMP_SEAM.drop, lane, 'glossy-plastic', ['route']),
    building('turbine-landing', [11600, 12000], [1500, 1900], R.turbineLanding, 'glass'),
    ramp('turbine-ramp-2', 'z', 1900, 2300 - RAMP_SEAM.gap, R.turbineLanding, R.turbineHub - RAMP_SEAM.drop, lane, 'glossy-plastic', ['route']),
    building('turbine-hub', [11600, 12000], [2300, 2720], R.turbineHub, 'metal', ['landmark']),
    box('turbine-mast', [11768, R.turbineHub, 2680], [11832, R.turbineHub + 640, 2720], 'chrome', { tags: ['landmark'] }),
    decor('turbine-nacelle', [11720, R.turbineHub + 600, 2640], [11880, R.turbineHub + 700, 2760], 'glossy-plastic', ['landmark']),
    decor('turbine-blade-up', [11788, R.turbineHub + 700, 2760], [11812, R.turbineHub + 1180, 2770], 'glossy-plastic', ['landmark']),
    decor('turbine-blade-left', [11380, R.turbineHub + 560, 2760], [11780, R.turbineHub + 584, 2770], 'glossy-plastic', ['landmark']),
    decor('turbine-blade-right', [11820, R.turbineHub + 560, 2760], [12220, R.turbineHub + 584, 2770], 'glossy-plastic', ['landmark']),
    box('grower-planter', [12140, R.turbinePlaza, 860], [12260, R.turbinePlaza + 24, 1000], 'grass'),
    decor('grower-tomatoes', [12150, R.turbinePlaza + 24, 870], [12250, R.turbinePlaza + 72, 990], 'foliage'),
    streakZ('streak-turbine-landing', [1520, 1880], 11800, R.turbineLanding),
  ];
}

/** Relay: plaza (1024) -> 144u gap -> relay roof 2 (864) -> 160u gap -> relay roof 3 (704). */
function relay(): BrushInput[] {
  const x: readonly [number, number] = [11400, 12160];
  const back: readonly [number, number] = [11950, 12150];
  return [
    building('relay-roof-2', x, [-1712, -1168], R.relay2, 'glass'),
    building('relay-roof-3', x, [-2400, -1872], R.relay3, 'concrete'),
    // Return ramps on the east lane, back up to the plaza.
    ramp('relay-ramp-3-2', 'z', -2072, -1712, R.relay3, R.relay2, back, 'glossy-plastic'),
    ramp('relay-ramp-2-plaza', 'z', -1384, -1024, R.relay2, R.turbinePlaza, back, 'glossy-plastic'),
    box('relay-kiosk', [11520, R.relay3, -2400], [11680, R.relay3 + 96, -2380], 'glossy-plastic', { tags: ['landmark'] }),
  ];
}

/**
 * Vent caps stepping down 24u each from the farm's north pad (1152) east to
 * the plaza (1024), 48u apart. A Flattener patrols beside them: it hunts at
 * more than run speed, so only a hop chain stays ahead of it.
 */
function vents(): BrushInput[] {
  const z: readonly [number, number] = [640, 896];
  const caps = [
    { x: [10096, 10304], top: 1128 },
    { x: [10352, 10560], top: 1104 },
    { x: [10608, 10816], top: 1080 },
    { x: [10864, 11072], top: 1056 },
  ] as const;
  return [
    ...caps.map((c, i) => building(`vent-${i + 1}`, c.x, z, c.top, 'metal')),
    ...caps.map((c, i) => decor(`vent-${i + 1}-grille`, [c.x[0] + 16, c.top, z[0] + 16], [c.x[1] - 16, c.top + 2, z[1] - 16], 'chrome')),
    building('vent-pad', [S.antennaFarm[0], 10048], [512, z[1]], R.antennaFarm, 'tile'),
    ramp('farm-ramp', 'x', 11300, S.antennaFarm[1], R.turbinePlaza, R.antennaFarm, [-480, -360], 'glossy-plastic'),
  ];
}

/** The tallest antenna, on the farm, with a maintenance ladder on its west face. */
function antenna(): BrushInput[] {
  return [
    box('antenna-mast', [10200, R.antennaFarm, -400], [10392, R.antennaTop, -208], 'metal', { tags: ['landmark'] }),
    decor('antenna-spire', [10288, R.antennaTop, -312], [10304, R.antennaTop + 480, -296], 'chrome', ['landmark']),
    decor('antenna-dish', [10232, R.antennaTop + 96, -420], [10360, R.antennaTop + 112, -188], 'chrome', ['landmark']),
  ];
}

/**
 * Koi pond. The deck sits in a notch cut into the south side of a row of
 * glass towers (the pond between two towers), open only to the south. From
 * the plaza lobe, north-east of the notch, a jump has to pass south of the
 * east tower's corner and then turn back north into the notch: more than a
 * right angle of bend. A straight jump hits the tower; sliding along its
 * south face carries Wren west, never north. Relay roof 2 is screened by
 * the lift shaft, and the koi-return roof below is 128u too low to climb.
 */
function koi(): BrushInput[] {
  return [
    building('koi-tower-west', [S.antennaFarm[0], 10500], [-1300, -512], R.koiTowers, 'glass', ['landmark']),
    building('koi-tower-east', [10848, 11040], [-1300, -512], R.koiTowers, 'glass', ['landmark']),
    building('koi-tower-back', [10500, 10848], [-1000, -512], R.koiTowers, 'glass'),
    building('turbine-plaza-lobe', [S.turbinePlaza[0], 11400], [-1150, -1024], R.turbinePlaza, 'tile'),
    building('koi-deck', [10500, 10848], [-1280, -1000], R.koiDeck, 'wood'),
    building('koi-return', [9600, 10848], [-1800, -1280], R.koiReturn, 'concrete'),
    building('relay-lift-shaft', [11200, 11260], [-1800, -1200], R.koiTowers, 'glass'),
    box('koi-pond-rim', [10560, R.koiDeck, -1200], [10790, R.koiDeck + 8, -1192], 'chrome'),
    decor('koi-lily-pads', [10580, R.koiDeck + 1, -1180], [10760, R.koiDeck + 2, -1040], 'foliage'),
  ];
}

/** Sprint platform at the east end of the maglev deck, reached by the ladder tower over the koi-return roof. */
function sprint(): BrushInput[] {
  return [
    slab('sprint-platform', [9344, S.antennaFarm[0]], [-640, -128], R.rail, 'concrete', ['landmark']),
    building('sprint-tower', [9600, S.antennaFarm[0]], [-1300, -640], R.rail, 'concrete'),
    decor('sprint-buffer-stop', [9344, R.rail, -640], [9360, R.rail + 64, -128], 'glossy-plastic'),
  ];
}

function sideWayfinding(): BrushInput[] {
  return [
    ...bubbleTrail('bubbles-turbine', [foot(11800, R.turbinePlaza, 820), foot(11800, R.turbineLanding, 1700), foot(11800, R.turbineHub, 2500)]),
    ...bubbleTrail('bubbles-relay', [foot(11600, R.relay2, -1400), foot(11600, R.relay3, -2100)]),
    ...bubbleTrail('bubbles-vents', [foot(9920, R.antennaFarm, 768), foot(10456, 1104, 768), foot(10968, 1056, 768)]),
  ];
}

export function eastHubBrushes(): BrushInput[] {
  return [...turbine(), ...relay(), ...vents(), ...antenna(), ...koi(), ...sprint(), ...sideWayfinding()];
}

export function eastHubLadders(): LadderInput[] {
  return [
    // Antenna maintenance ladder, west face of the mast.
    ladder('antenna-ladder', [10196, R.antennaFarm, -336], [10200, R.antennaTop + 16, -272], [-1, 0, 0]),
    // Sprint tower, south face, from the koi-return roof up to the maglev deck.
    ladder('sprint-tower-ladder', [9664, R.koiReturn, -1304], [9728, R.rail + 16, -1300], [0, 0, -1]),
  ];
}
