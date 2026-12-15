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

const { terracesA, tier1, tier2, terracesB, canopy, shaft } = LAYOUT;

/** Spawn on the atrium tiles, facing east toward the terraces. */
export const SPAWN: Vec3Tuple = [700, FOOT, 0];
/** Junction south of the solar roof where the descent ends and side trips start and finish. */
export const HUB: Vec3Tuple = [100, FOOT, -2300];

/** Seed catalogue orb in the far north-east corner of the fern garden, the furthest floor from the vault. */
export const SEED_ORB: Vec3Tuple = [3900, 36, 3380];
/** The orb's spot on the garden floor, for lines that run through it. */
const SEED_ORB_FLOOR: Vec3Tuple = [SEED_ORB[0], FOOT, SEED_ORB[2]];
/** West of the orb on the carry lane, far enough past it that any end gate (128u) is reached only with the orb in hand. */
const CARRY_START: Vec3Tuple = [SEED_ORB[0] - 200, FOOT, SEED_ORB[2]];
/** X of the north-south lane into the vault shaft: its east side, so a drop from the north falls clear of the ladder on the west wall. */
const VAULT_X = shaft.xMax - 56;
/** Vault floor at the bottom of the shaft, by the south wall where a drop from the north lands. Inside the drop-off radius. */
export const VAULT_FLOOR: Vec3Tuple = [VAULT_X, FOOT, shaft.zMin + 40];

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

/** Two steps west of the trellis-2 top: the pilot keeps facing the wall until it is off the ladder. */
const CANOPY_LANDING: Vec3Tuple = [1450, at(canopy.top), 2100];

/** Dash's vine climb: both trellises and every planter in between, from the foot of the A terraces to the canopy. */
export const VINE_CLIMB = buildLine(
  [hint(CHECKPOINTS.terraces, 'release-jump')],
  TERRACES_A,
  TRELLIS_1,
  TERRACES_B,
  TRELLIS_2.slice(0, 3),
  [CANOPY_LANDING],
);

/** Lawn south of the roof to the first planter, run to the release point: shared by the sticky-note line and the seed vault. */
const LAWN_TO_TERRACES: LineStep[] = [[1000, FOOT, -1550], hint([1700, FOOT, 0], 'release-jump')];

/**
 * Sticky-note line: the whole terrace line, from the lawn up both planter
 * runs to the top-terrace glass, along the north lane.
 */
export const STICKY_NOTE_LINE = buildLine(
  [CHECKPOINTS.lawn],
  LAWN_TO_TERRACES,
  TERRACES_A,
  TRELLIS_1,
  [[3600, at(tier2.top), 1800]],
  stepClimb(facesB, -1, tier2.top, 1800),
  [[1680, at(TIER3_TOP), 1800]],
);

/** From the top terrace down into the fern garden and east to the catalogue orb. Not timed: the delivery starts at the pickup. */
export const SEED_ORB_APPROACH = buildLine([
  CHECKPOINTS.topTerrace,
  [2000, at(TIER3_TOP), 2100],
  [2000, FOOT, 2500],
  // Run, not hop, into the corner: the approach is not timed, and at hop speed the hook overshoots the orb.
  hint([3300, FOOT, 2960], 'release-jump'),
  [3960, FOOT, 2960],
  // Hook round east of the orb so Wren takes it already heading west.
  [4100, FOOT, 3200],
  SEED_ORB_FLOOR,
  CARRY_START,
]);

/**
 * Seed vault delivery, from just past the catalogue orb in the far north-east corner
 * of the fern garden to the vault at the foot of a shaft in the canopy. The
 * deck and the plant-room glass wall the garden off from the atrium, so the
 * carry goes all the way round: west along the garden, south down the lawn
 * past the roof, then the whole climb (four crouch-jumps, a trellis, three
 * crouch-jumps, a trellis) and a drop down the shaft.
 */
export const SEED_VAULT_LINE = buildLine(
  // The lawn corner is wide: the carry arrives at hop speed (1000+ u/s) and would clip the pufferfish shelf on a tight turn.
  [CARRY_START, [-200, FOOT, 3380], [-200, FOOT, -2000], [400, FOOT, -2450], [1150, FOOT, -2300], [1150, FOOT, -1550]],
  LAWN_TO_TERRACES.slice(1),
  TERRACES_A,
  TRELLIS_1,
  TERRACES_B,
  TRELLIS_2.slice(0, 3),
  [CANOPY_LANDING, [VAULT_X, at(canopy.top), 1700], [VAULT_X, at(canopy.top), shaft.zMax + 40], VAULT_FLOOR],
);
