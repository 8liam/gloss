import type { Vec3Tuple } from '../../lib/contracts';
import { GA_TERRACE } from './greenhouse-arcology.config';
import { LAYOUT, TIER3_TOP, terraceFaces } from './greenhouse-arcology.geometry';
import { buildLine, hint, type LineStep } from './greenhouse-arcology.line';

/**
 * Line sections through the arcology. Points sit 8u above the floor they
 * run on. The fast line, Dash's trial, the sticky-note line and the
 * walkthrough legs are all built from these, so a geometry change moves
 * every line at once.
 */
const FOOT = 8;
const at = (top: number): number => top + FOOT;

const { terracesA, tier1, tier2, terracesB, canopy } = LAYOUT;

/** Spawn on the atrium tiles, facing east toward the terraces. */
export const SPAWN: Vec3Tuple = [700, FOOT, 0];
/** Junction south of the solar roof where the descent ends and side trips start and finish. */
export const HUB: Vec3Tuple = [100, FOOT, -2300];

/** Lane (z) from the top terrace to the vault shaft, square-on to the shaft's west wall. */
export const VAULT_LANE = 1976;
/** Seed catalogue orb on the top terrace, on a straight of the vault lane (the pilot cuts corners). */
export const SEED_ORB: Vec3Tuple = [2000, TIER3_TOP + 36, VAULT_LANE];

/** Where the roof surf meets the lawn, south of the wedge. */
export const SURF_EXIT: Vec3Tuple = [60, FOOT, -1500];

/** Checkpoint positions. Trials and the delivery start on one, so tests and retries spawn in the start gate. */
export const CHECKPOINTS = {
  terraces: [2300, FOOT, 0],
  tier1: [3900, at(tier1.top), 0],
  deck: [4100, at(tier2.top), 1550],
  topTerrace: [2132, at(TIER3_TOP), 1600],
  canopy: [1450, at(canopy.top), 2100],
  lawn: [110, FOOT, -1700],
} as const satisfies Record<string, Vec3Tuple>;

/** Crouch-jump up a run of planter steps along the lane z = `lane`. `base` is the floor before the first step. */
function stepClimb(faces: readonly number[], direction: 1 | -1, base: number, lane: number): LineStep[] {
  const out: LineStep[] = [];
  faces.forEach((face, i) => {
    const below = base + GA_TERRACE.stepRise * i;
    const above = below + GA_TERRACE.stepRise;
    out.push(hint([face - direction * GA_TERRACE.takeoffLead, at(below), lane], 'crouch-jump'));
    out.push([face + direction * GA_TERRACE.takeoffLead, at(above), lane]);
  });
  return out;
}

const facesA = terraceFaces(terracesA.faceX, terracesA.steps, 1);
const facesB = terraceFaces(terracesB.faceX, terracesB.steps, -1);

/** Atrium tiles to the first planter: hop for speed, then run so the crouch-jumps meet the lips at run speed. */
export const ATRIUM_RUN: LineStep[] = [SPAWN, [1250, FOOT, 0], hint([1700, FOOT, 0], 'release-jump')];

/** Four crouch-jump terraces east along z=0. */
export const TERRACES_A: LineStep[] = stepClimb(facesA, 1, 0, 0);

/** Tier-1 landing north to the first vine trellis, up it onto the misting deck. */
export const TRELLIS_1: LineStep[] = [
  hint([4100, at(tier1.top), 300], 'hold-jump'),
  hint([4100, at(tier1.top), 700], 'release-jump'),
  [4100, at(tier1.top), tier2.zMin - 20],
  [4100, at(tier2.top), tier2.zMin - 20],
  [4100, at(tier2.top), tier2.zMin + 150],
];

/** Misting deck west along z=1600 and up the three B terraces. */
export const TERRACES_B: LineStep[] = [[3800, at(tier2.top), 1600], ...stepClimb(facesB, -1, tier2.top, 1600)];

/** Top terrace to the second trellis on the canopy wall, up onto the canopy, hop again. */
export const TRELLIS_2: LineStep[] = [
  [1800, at(TIER3_TOP), 2100],
  [canopy.xMax + 20, at(TIER3_TOP), 2100],
  [canopy.xMax + 20, at(canopy.top), 2100],
  hint([1450, at(canopy.top), 2100], 'hold-jump'),
];

/** Canopy diagonal past the radio and over the edge onto the solar roof. */
export const CANOPY_RUN: LineStep[] = [
  [1050, at(canopy.top), 1700],
  [700, at(canopy.top), 1300],
];

/** Solar-glass roof surf, south and down, onto the lawn. Points ride the 60-degree face. */
export const ROOF_SURF: LineStep[] = [
  [540, 870, 1000],
  [400, 625, 200],
  [250, 366, -600],
  [90, 60, -1150],
  SURF_EXIT,
  HUB,
];


/** The intended speedrun line, spawn to the lawn. */
export const FAST_LINE = buildLine(ATRIUM_RUN, TERRACES_A, TRELLIS_1, TERRACES_B, TRELLIS_2, CANOPY_RUN, ROOF_SURF);

/** Dash's vine climb: both trellises and every planter in between, from the foot of the A terraces to the canopy. */
export const VINE_CLIMB = buildLine(
  [hint(CHECKPOINTS.terraces, 'release-jump')],
  TERRACES_A,
  TRELLIS_1,
  TERRACES_B,
  TRELLIS_2.slice(0, 3),
  [[1450, at(canopy.top), 2100]],
);

/** Sticky-note line: the misting deck to the top-terrace glass, along the north lane. */
export const STICKY_NOTE_LINE = buildLine([
  hint(CHECKPOINTS.deck, 'release-jump'),
  [3600, at(tier2.top), 1800],
  ...stepClimb(facesB, -1, tier2.top, 1800),
  [1680, at(TIER3_TOP), 1800],
]);

/**
 * Seed vault delivery: the catalogue orb waits on the top terrace. Carry it
 * east down the B planters along the vault lane, then drop down the ladder
 * shaft to the vault floor. The lane meets the shaft square-on from the west,
 * so the fall stays clear of the ladder on the north wall.
 */
export const SEED_VAULT_LINE = buildLine([
  CHECKPOINTS.topTerrace,
  [1800, at(TIER3_TOP), VAULT_LANE],
  [SEED_ORB[0], at(TIER3_TOP), VAULT_LANE],
  [2500, TIER3_TOP - 56, VAULT_LANE],
  [2900, TIER3_TOP - 120, VAULT_LANE],
  [3150, at(tier2.top), VAULT_LANE],
  [3296, at(tier2.top), VAULT_LANE],
  [3296, 8, VAULT_LANE],
]);

