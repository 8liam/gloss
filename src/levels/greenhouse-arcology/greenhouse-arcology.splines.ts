import type { LevelRoute, LevelSpline, Vec3Tuple } from '../../lib/contracts';
import { GA_PARS } from './greenhouse-arcology.config';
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

function patrol(id: string, points: Vec3Tuple[], closed = true): RouteSpline {
  return { id, points, closed, hints: [] };
}

export const routeSplines: RouteSpline[] = [
  routed('ga-fast-line', FAST_LINE, { id: 'ga-fast-line', kind: 'fast-line', parSeconds: GA_PARS.fastLine }),
  routed('ga-vine-climb', VINE_CLIMB, { id: 'ga-vine-climb', kind: 'time-trial', parSeconds: GA_PARS.vineClimb }),
  routed('ga-sticky-note-line', STICKY_NOTE_LINE, { id: 'ga-sticky-note-line', kind: 'time-trial', parSeconds: GA_PARS.stickyNoteLine }),
  routed('ga-seed-vault', SEED_VAULT_LINE, { id: 'ga-seed-vault', kind: 'delivery', parSeconds: GA_PARS.seedVault }),
  // Flatteners hover between terraces, off the line: they punish a stall at a step face, not a clean run.
  patrol('patrol-terraces', [
    [2700, 150, -520],
    [3700, 300, -520],
  ], false),
  patrol('patrol-tier-1', [
    [4360, 340, 500],
    [4360, 340, 1300],
  ], false),
  patrol('patrol-canopy', [
    [700, 1040, 2450],
    [1500, 1040, 2450],
    [1500, 1040, 2520],
    [700, 1040, 2520],
  ]),
];

export const walkthroughSplines: LevelSpline[] = Object.entries(WALKTHROUGH_LINES).map(([id, line]) => ({
  id,
  points: line.points,
  closed: false,
}));
