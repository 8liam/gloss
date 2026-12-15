import type { LevelInput } from '../../lib/contracts';
import { surfLinePoints, type Vec3 } from './media-district.builders';
import { MD_PARS } from './media-district.config';

type SplineInput = NonNullable<LevelInput['splines']>[number];
type RouteInput = NonNullable<LevelInput['routes']>[number];

/** Avenue end, where the fast line drops onto the Big Screen. */
const AVENUE_END_X = 3584;

/** Shared tail of every line that crosses the gorge on the Big Screen: avenue, surf, landing. */
export const BIG_SCREEN_RUN: Vec3[] = [[AVENUE_END_X - 100, 8, 0], ...surfLinePoints(AVENUE_END_X, 0, 0), [4884, -504, 0]];

/** Sticky block, ladder and uplink: the crouch-jump and climb that end the fast line. */
export const UPLINK_CLIMB: Vec3[] = [
  [6376, -504, 0], // release jump: settle to run speed
  [6876, -504, 0], // crouch-jump 100 before the sticky block face
  [7236, -440, 0], // on the block
  [7532, -440, 0], // ladder base
  [7532, 8, 0], // ladder top
  [7752, 8, 0], // uplink roof
  [8224, 8, 0], // uplink dish
];

/** Dash's headline loop around the Headline block: north street, ring connector, Broadcast Avenue. Ends on its start. */
export const HEADLINE_LOOP: Vec3[] = [
  [384, 8, -1152],
  [900, 8, -1280],
  [3200, 8, -1280],
  [3328, 8, -1120],
  [3328, 8, -200],
  [3168, 8, 0],
  [1024, 8, 0],
  [640, 8, -320],
  [384, 8, -1152],
];

/** The bulletin run: anchor, orb, avenue, Big Screen, Low Feed, studio steps. */
export const BREAKING_NEWS_RUN: Vec3[] = [[-384, 8, 1040], [-384, 8, 704], [512, 8, 160], [1024, 8, 0], ...BIG_SCREEN_RUN, [6000, -504, 400], [6656, -504, 640]];

export const MD_SPLINES: SplineInput[] = [
  { id: 'md-fast-line', points: [[0, 8, 0], ...BIG_SCREEN_RUN, ...UPLINK_CLIMB] },
  { id: 'md-headline-loop-line', points: HEADLINE_LOOP },
  { id: 'md-breaking-news-run', points: BREAKING_NEWS_RUN },
];

/** Hints for UPLINK_CLIMB starting at spline index `i0`. */
export function uplinkClimbHints(i0: number): RouteInput['hints'] {
  return [
    { at: i0, action: 'release-jump' },
    { at: i0 + 1, action: 'crouch-jump' },
    { at: i0 + 2, action: 'hold-jump' },
    { at: i0 + 3, action: 'release-jump' },
    { at: i0 + 5, action: 'hold-jump' },
  ];
}

export const MD_ROUTES: RouteInput[] = [
  { id: 'md-fast-line', kind: 'fast-line', splineId: 'md-fast-line', parSeconds: MD_PARS.fastLine, hints: uplinkClimbHints(1 + BIG_SCREEN_RUN.length) },
  { id: 'md-headline-loop', kind: 'time-trial', splineId: 'md-headline-loop-line', parSeconds: MD_PARS.headlineLoop },
  // Par for the bulletin orb. Delivery routes are timed by the orb, not by gates.
  { id: 'md-breaking-news', kind: 'delivery', splineId: 'md-breaking-news-run', parSeconds: MD_PARS.breakingNews },
];
