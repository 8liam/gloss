import type { LevelRoute, LevelSpline, Vec3Tuple } from '../../lib/contracts';
import { GA_FLATTENER, GA_PARS } from './greenhouse-arcology.config';
import type { Line, RouteHint } from './greenhouse-arcology.line';
import { FAST_LINE, SEED_VAULT_LINE, STICKY_NOTE_LINE, VINE_CLIMB } from './greenhouse-arcology.lines';
import { WALKTHROUGH_LINES } from './greenhouse-arcology.walkthrough-lines';

interface RouteSpline {
  readonly id: string;
  readonly points: Vec3Tuple[];
  readonly closed: boolean;
  readonly hints: RouteHint[];
  readonly route?: { readonly id: string; readonly kind: LevelRoute['kind']; readonly parSeconds: number };
}

function routed(id: string, line: Line, route: RouteSpline['route']): RouteSpline {
  return { id, points: line.points, closed: false, hints: line.hints, route };
}

function patrol(id: string, points: readonly Vec3Tuple[], closed: boolean): RouteSpline {
  return { id, points: [...points], closed, hints: [] };
}

/**
 * Flattener patrols, open lines it ping-pongs along. Each runs beside a stretch where stopping is
 * tempting, high enough to clear every brush along it:
 * - terraceWest, terraceEast: south of the A planters at y=300, 320u off the lane, two faces each.
 *   Short patrols, so a stall at any face is in range again within seconds.
 * - tier1: over the east service corridor, 420u east of the trellis-1 foot, below the deck lip.
 * - canopy: along the canopy's north edge, 420u north of the trellis-2 top. The radio band is on the
 *   canopy's far west edge, far enough that the hunter loses a runner before the call stops them.
 */
export const PATROLS = {
  terraceWest: [
    [2450, 300, -320],
    [2900, 300, -320],
  ],
  terraceEast: [
    [3300, 300, -320],
    [3750, 300, -320],
  ],
  tier1: [
    [4520, 300, 1100],
    [4520, 300, 1300],
  ],
  canopy: [
    [1250, 1040, 2520],
    [1560, 1040, 2520],
  ],
} as const satisfies Record<keyof typeof GA_FLATTENER, readonly Vec3Tuple[]>;

export type PatrolZone = keyof typeof PATROLS;

/** Kebab-case spline id for a zone's patrol: the Flattener's id with `patrol-` for `flattener-`. */
export const patrolSplineId = (zone: PatrolZone): string => GA_FLATTENER[zone].id.replace(/^flattener-/, 'patrol-');

export const routeSplines: RouteSpline[] = [
  routed('ga-fast-line', FAST_LINE, { id: 'ga-fast-line', kind: 'fast-line', parSeconds: GA_PARS.fastLine }),
  routed('ga-vine-climb', VINE_CLIMB, { id: 'ga-vine-climb', kind: 'time-trial', parSeconds: GA_PARS.vineClimb }),
  routed('ga-sticky-note-line', STICKY_NOTE_LINE, { id: 'ga-sticky-note-line', kind: 'time-trial', parSeconds: GA_PARS.stickyNoteLine }),
  routed('ga-seed-vault', SEED_VAULT_LINE, { id: 'ga-seed-vault', kind: 'delivery', parSeconds: GA_PARS.seedVault }),
  ...(Object.keys(PATROLS) as PatrolZone[]).map((zone) => patrol(patrolSplineId(zone), PATROLS[zone], false)),
];

export const walkthroughSplines: LevelSpline[] = Object.entries(WALKTHROUGH_LINES).map(([id, line]) => ({
  id,
  points: line.points,
  closed: false,
}));
