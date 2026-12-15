import type { LevelRoute, Vec3Tuple } from '../../lib/contracts';

export type HintAction = LevelRoute['hints'][number]['action'];
export type RouteHint = LevelRoute['hints'][number];

/** One spline point, optionally with autopilot hints that fire when progress reaches it. */
export type LineStep = Vec3Tuple | { readonly at: Vec3Tuple; readonly hints: readonly HintAction[] };

export interface Line {
  readonly points: Vec3Tuple[];
  readonly hints: RouteHint[];
}

/**
 * Flattens line sections into spline points and index-based hints, so shared
 * sections (the terrace climb, the roof surf) are written once and reused by
 * the fast line, the trials and the walkthrough.
 */
export function buildLine(...sections: readonly (readonly LineStep[])[]): Line {
  const points: Vec3Tuple[] = [];
  const hints: RouteHint[] = [];
  for (const step of sections.flat()) {
    if (isPoint(step)) {
      points.push(step);
      continue;
    }
    for (const action of step.hints) hints.push({ at: points.length, action });
    points.push(step.at);
  }
  return { points, hints };
}

const isPoint = (step: LineStep): step is Vec3Tuple => Array.isArray(step);

/** A point with hints. */
export const hint = (at: Vec3Tuple, ...hints: HintAction[]): LineStep => ({ at, hints });

/** A built line back into steps, hints kept, so it can be extended or prefixed. */
export function stepsOf(line: Line): LineStep[] {
  return line.points.map((point, i) => {
    const actions = line.hints.filter((h) => h.at === i).map((h) => h.action);
    return actions.length > 0 ? hint(point, ...actions) : point;
  });
}
