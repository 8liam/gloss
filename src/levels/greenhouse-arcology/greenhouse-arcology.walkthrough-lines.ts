import type { Vec3Tuple } from '../../lib/contracts';
import { LAYOUT, TIER3_TOP } from './greenhouse-arcology.geometry';
import { buildLine, hint, stepsOf, type HintAction, type Line, type LineStep } from './greenhouse-arcology.line';
import {
  CANOPY_RUN,
  CHECKPOINTS,
  HUB,
  ROOF_SURF,
  SPAWN,
  SURF_EXIT,
  TERRACES_A,
  TERRACES_B,
  TRELLIS_1,
  TRELLIS_2,
  SEED_ORB_APPROACH,
  SEED_VAULT_LINE,
  STICKY_NOTE_LINE,
  VAULT_FLOOR,
  VINE_CLIMB,
} from './greenhouse-arcology.lines';

/**
 * Walkthrough leg splines (`wt-*`). Each leg starts where the previous one
 * ends. Main legs end at HUB; the optional side-content block starts and
 * ends at HUB too, so a main-story playthrough can skip it and still chain.
 */
const F = 8;
const { tier2, canopy, irrigationTower: tower, shelf, shaft } = LAYOUT;
const DECK = tier2.top + F;
const TOP = TIER3_TOP + F;
const CANOPY = canopy.top + F;

/** Where each leg ends, for the next leg's first point. */
const DASH_SPOT: Vec3Tuple = [1380, F, -380];
const ZIGZAG_END: Vec3Tuple = [900, F, 650];
/** Just inside the radio band, where the call first stops a player, with a run-up left to the roof lip. */
const RADIO_SPOT: Vec3Tuple = [860, canopy.top + F, 1580];
const MIKA_SPOT: Vec3Tuple = [1350, F, -1220];
const SHELF_EXIT: Vec3Tuple = [1500, F, -1950];
const TOWER_MIKA_SPOT: Vec3Tuple = [1980, F, -900];
/** South of the tower, far enough out that Wren has landed from the 448u drop before any end gate (128u) is reached. */
const TOWER_FOOT: Vec3Tuple = [2300, F, -1760];
const STICKY_END: Vec3Tuple = [1680, TOP, 1800];
const TENDER_SPOT: Vec3Tuple = [2120, TOP, 1450];
const GARDENER_SPOT: Vec3Tuple = [3500, DECK, 2060];
const LEAF_SPOT: Vec3Tuple = [4200, 200, 2660];
/** Past the wallpaper on the line in from the balcony, still on the leaf, so an end gate (128u) is only reached after the wallpaper. */
const LEAF_END: Vec3Tuple = [4340, 200, 2670];
/** First point of the canopy run, the heading off the vine-climb finish. */
const CANOPY_HEADING: Vec3Tuple = [1050, CANOPY, 1700];
/** Foot of the vault ladder on the shaft's west wall. */
const VAULT_LADDER_FOOT: Vec3Tuple = [shaft.xMin + 20, F, (shaft.zMin + shaft.zMax) / 2];
const VINE_END = VINE_CLIMB.points[VINE_CLIMB.points.length - 1] ?? CHECKPOINTS.canopy;

/** Ring insets (from the flat region's edge) for the atrium repaint spiral, outermost first. */
const REPAINT_RINGS = [250, 500, 750] as const;
/** Inset of the optional edge ring: close enough to the flat region's edge to paint it, clear of the irrigation tower. */
const REPAINT_EDGE_INSET = 150;
const REPAINT = { x0: 700, x1: 2500, z0: -1200, z1: 800, chamfer: 250 } as const;
/**
 * The edge ring's way out and way back to HUB. The way back runs south, then west into HUB, and never
 * retraces the way out: the leg starts and ends at HUB, and a shared segment makes the pilot's first
 * projection a float tie between the leg's start and its end, which differs across CPUs.
 */
const REPAINT_EDGE_OUT: Vec3Tuple = [600, F, -1600];
const REPAINT_EDGE_BACK: Vec3Tuple = [800, F, HUB[2]];
/** Just past HUB on the line in, so the end gate (128u) is reached well inside the next leg's start tolerance. */
const REPAINT_EDGE_END: Vec3Tuple = [HUB[0] - 40, F, HUB[2]];

/**
 * A leg's first point plus a point halfway to `next` that carries `actions`.
 * A hint on point 0 is unreliable: the pilot resyncs to wherever the last leg
 * stopped (the playthrough walks up to the NPC first), and hints behind that
 * are treated as fired. Halfway is past any such walk.
 */
const START_LEAD_SHARE = 0.5;
function start(from: Vec3Tuple, next: Vec3Tuple, ...actions: HintAction[]): LineStep[] {
  const t = START_LEAD_SHARE;
  const lead: Vec3Tuple = [from[0] + (next[0] - from[0]) * t, from[1] + (next[1] - from[1]) * t, from[2] + (next[2] - from[2]) * t];
  return [from, hint(lead, ...actions)];
}

/** One counter-clockwise chamfered ring over the flat atrium, `inset` in from its edge. */
function ring(inset: number): LineStep[] {
  const x0 = REPAINT.x0 + inset;
  const x1 = REPAINT.x1 - inset;
  const z0 = REPAINT.z0 + inset;
  const z1 = REPAINT.z1 - inset;
  const c = Math.min(REPAINT.chamfer, (x1 - x0) / 2, (z1 - z0) / 2);
  return [
    [x0, F, z0 + c],
    [x0 + c, F, z0],
    [x1 - c, F, z0],
    [x1, F, z0 + c],
    [x1, F, z1 - c],
    [x1 - c, F, z1],
    [x0 + c, F, z1],
    [x0, F, z1 - c],
  ];
}
export const WALKTHROUGH_LINES: Record<string, Line> = {
  // Main story. Legs that end at an NPC release jump first, so Wren arrives at run speed and stops there.
  'wt-arrival': buildLine(start(SPAWN, DASH_SPOT, 'release-jump'), [DASH_SPOT]),
  // Spiral of rings over the flat atrium tiles at hop speed: air-strafed turns keep the meter full while it paints.
  'wt-repaint-atrium': buildLine([DASH_SPOT, ...REPAINT_RINGS.flatMap((inset) => ring(inset)), ZIGZAG_END]),
  'wt-climb': buildLine(
    [ZIGZAG_END, hint([1200, F, 300], 'release-jump'), [1700, F, 0]],
    TERRACES_A,
    TRELLIS_1,
    TERRACES_B,
    TRELLIS_2,
    [hint([1100, canopy.top + F, 1750], 'release-jump'), RADIO_SPOT],
  ),
  'wt-roof-descent': buildLine([RADIO_SPOT], CANOPY_RUN.slice(1), ROOF_SURF.slice(0, -2), [hint(SURF_EXIT, 'release-jump'), HUB]),

  // Side content, HUB to HUB.
  // Hop the atrium's outer edge to finish the repaint (a fork run needs every area at 100%).
  'wt-repaint-edges': buildLine([HUB, REPAINT_EDGE_OUT], ring(REPAINT_EDGE_INSET), [
    [REPAINT.x0 + REPAINT_EDGE_INSET, F, REPAINT.z0 + REPAINT.chamfer],
    REPAINT_EDGE_BACK,
    REPAINT_EDGE_END,
  ]),
  'wt-pufferfish-mika': buildLine(start(HUB, MIKA_SPOT, 'release-jump'), [MIKA_SPOT]),
  'wt-pufferfish-shelf': buildLine(start(MIKA_SPOT, [1700, F, -900], 'release-jump'), [
    [1700, F, -900],
    hint([1700, F, shelf.zMax + 100], 'crouch-jump'),
    [1700, shelf.floor + F, -1620],
    [1700, F, shelf.zMin - 120],
    SHELF_EXIT,
  ]),
  // West around the shelf planter, then east to Mika at the tower.
  'wt-axolotl-mika': buildLine(start(SHELF_EXIT, [1450, F, -1350], 'release-jump'), [[1450, F, -1350], TOWER_MIKA_SPOT]),
  'wt-axolotl-tower': buildLine(start(TOWER_MIKA_SPOT, [2300, F, -1000], 'release-jump'), [
    [2300, F, -1000],
    [2300, F, tower.max[1] + 20],
    [2300, tower.top + F, tower.max[1] + 20],
    [2300, tower.top + F, -1240],
    [2300, tower.top + F, tower.min[1] - 20],
    TOWER_FOOT,
  ]),
  'wt-vine-climb-dash': buildLine([TOWER_FOOT, hint([2000, F, -1500], 'release-jump'), DASH_SPOT]),
  'wt-vine-climb-run': buildLine(start(DASH_SPOT, [1900, F, 0], 'release-jump'), [[1900, F, 0]], stepsOf(VINE_CLIMB)),
  // Off the canopy and down the solar roof to the lawn, where the sticky-note line starts.
  // The surf ends at hop speed, so swing out past the hub and walk back in: the leg must end on the ground, not mid-hop.
  'wt-sticky-note-approach': buildLine(start(VINE_END, CANOPY_HEADING, 'hold-jump'), CANOPY_RUN, ROOF_SURF.slice(0, -2), [
    hint(SURF_EXIT, 'release-jump'),
    [-350, F, -1900],
    HUB,
    CHECKPOINTS.lawn,
  ]),
  'wt-sticky-note-line': STICKY_NOTE_LINE,
  'wt-seed-vault-tender': buildLine(start(STICKY_END, TENDER_SPOT, 'release-jump'), [TENDER_SPOT]),
  'wt-seed-orb': buildLine([TENDER_SPOT], stepsOf(SEED_ORB_APPROACH).slice(1)),
  'wt-seed-vault-run': SEED_VAULT_LINE,
  // Up the vault ladder onto the canopy, off its east edge onto the top terrace, down the B planters to the gardener.
  'wt-vault-climb': buildLine(start(VAULT_FLOOR, VAULT_LADDER_FOOT, 'release-jump'), [
    VAULT_LADDER_FOOT,
    [VAULT_LADDER_FOOT[0], CANOPY, VAULT_LADDER_FOOT[2]],
    [shaft.xMin - 80, CANOPY, VAULT_LADDER_FOOT[2]],
    [shaft.xMin - 80, CANOPY, 1500],
    [canopy.xMax - 20, CANOPY, 1500],
    [1700, TOP, 1500],
    [2400, TOP - 64, 1500],
    [2800, TOP - 128, 1500],
    [3300, DECK, 1500],
    GARDENER_SPOT,
  ]),
  'wt-dew-leaf': buildLine([
    GARDENER_SPOT,
    [4200, DECK, 1500],
    [3760, DECK, 1750],
    [3760, DECK, 2490],
    // Release in the air off the balcony, so Wren lands on the leaf and runs instead of hopping over the wallpaper.
    hint([3820, 380, 2600], 'release-jump'),
    [4060, 200, 2650],
    LEAF_SPOT,
    LEAF_END,
  ]),
  'wt-dew-leaf-return': buildLine([LEAF_END, [4200, F, 3100], [-300, F, 3150], hint([-300, F, -1400], 'release-jump'), HUB]),
  'wt-exit': buildLine([HUB, [-1000, F, -1500], [-1900, F, -1500]]),
};
