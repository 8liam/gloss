import { HUB_AREA_ID, type AreaId, type Level, type Objective, type Quest } from '../contracts';
import { districtName } from './districts';
import { COMPASS_ARROWS, UNITS_PER_METRE, WAYPOINT_TEXT } from './waypoint.config';

/** A point on the ground the compass points at, with what it is. */
export interface Waypoint {
  readonly x: number;
  readonly z: number;
  readonly label: string;
}

/** An area-exit trigger of a level: where it is and where it goes. */
export interface AreaExit {
  readonly id: string;
  readonly target: AreaId;
  readonly x: number;
  /** Floor and top of the trigger box. */
  readonly floor: number;
  readonly top: number;
  readonly z: number;
}

/** The compass readout for a waypoint from the player's view. */
export interface Bearing {
  readonly arrow: (typeof COMPASS_ARROWS)[number];
  readonly metres: number;
}

/** A Bearing a caller owns and lets `bearingTo` fill, to skip one allocation per frame. */
export type MutableBearing = { -readonly [K in keyof Bearing]: Bearing[K] };

/** Every area exit in a level, at the centre of its trigger box. */
export function areaExits(level: Level): AreaExit[] {
  return level.triggers.flatMap((t) =>
    t.kind === 'area-exit' && t.targetArea
      ? [{ id: t.id, target: t.targetArea, x: (t.min[0] + t.max[0]) / 2, floor: t.min[1], top: t.max[1], z: (t.min[2] + t.max[2]) / 2 }]
      : [],
  );
}

/** The area an objective takes place in. Talk, collect and choose use the quest's area. */
function objectiveArea(quest: Quest, objective: Objective): AreaId {
  return 'area' in objective ? objective.area : quest.area;
}

/** The waypoint at the exit to `target`, else the exit back to the hub. Null when the level has neither. */
export function exitWaypoint(level: Level, target: AreaId, exits: readonly AreaExit[] = areaExits(level)): Waypoint | null {
  const exit = exits.find((e) => e.target === target) ?? exits.find((e) => e.target === HUB_AREA_ID);
  return exit ? { x: exit.x, z: exit.z, label: WAYPOINT_TEXT.exitTo.replace('{area}', districtName(exit.target)) } : null;
}

/** The exit closest to the player on the ground plane. Null for a level without exits. */
export function nearestExit(exits: readonly AreaExit[], player: readonly [number, number, number]): AreaExit | null {
  let best: AreaExit | null = null;
  let bestDistance = Infinity;
  for (const exit of exits) {
    const distance = Math.hypot(exit.x - player[0], exit.z - player[2]);
    if (distance < bestDistance) {
      best = exit;
      bestDistance = distance;
    }
  }
  return best;
}

function localWaypoint(level: Level, objective: Objective, carryingOrb: boolean, label: string): Waypoint | null {
  const at = (position: readonly [number, number, number] | undefined): Waypoint | null =>
    position ? { x: position[0], z: position[2], label } : null;
  switch (objective.kind) {
    case 'reach': {
      const t = level.triggers.find((trigger) => trigger.id === objective.triggerId);
      return t ? { x: (t.min[0] + t.max[0]) / 2, z: (t.min[2] + t.max[2]) / 2, label } : null;
    }
    case 'deliver': {
      const type = carryingOrb ? 'orb-dropoff' : 'orb-pickup';
      return at(level.entities.find((e) => e.type === type && e.deliveryId === objective.deliveryId)?.position);
    }
    case 'talk':
      return at(level.entities.find((e) => e.type === 'npc' && e.characterId === objective.characterId)?.position);
    case 'finish-route':
    case 'beat-ghost': {
      const route = level.routes.find((r) => r.id === objective.routeId);
      return at(level.splines.find((s) => s.id === route?.splineId)?.points[0]);
    }
    default:
      return null;
  }
}

/**
 * Where the active objective sends the compass: the objective itself when it
 * is in this level, else the exit toward its area (or back to the hub). Null
 * when there is no objective or it has no place in the level. Depends only on
 * its arguments, so callers may cache it per level, objective and orb state.
 */
export function objectiveWaypoint(
  level: Level,
  active: { readonly quest: Quest; readonly objective: Objective } | null,
  carryingOrb: boolean,
  exits: readonly AreaExit[] = areaExits(level),
): Waypoint | null {
  if (!active) return null;
  const area = objectiveArea(active.quest, active.objective);
  if (area !== level.id) return exitWaypoint(level, area, exits);
  return localWaypoint(level, active.objective, carryingOrb, active.quest.title);
}

/**
 * Where the compass points: the objective waypoint, else the nearest exit.
 */
export function pickWaypoint(
  level: Level,
  player: readonly [number, number, number],
  active: { readonly quest: Quest; readonly objective: Objective } | null,
  carryingOrb: boolean,
): Waypoint | null {
  const exits = areaExits(level);
  const target = objectiveWaypoint(level, active, carryingOrb, exits);
  if (target) return target;
  const nearest = nearestExit(exits, player);
  return nearest ? exitWaypoint(level, nearest.target, exits) : null;
}

/**
 * Arrow and distance from the player to a waypoint. `yaw` uses the library
 * convention: 0 faces -Z, positive turns toward -X.
 */
export function bearingTo(player: readonly [number, number, number], yaw: number, target: Waypoint, out: MutableBearing = { arrow: COMPASS_ARROWS[0], metres: 0 }): Bearing {
  const dx = target.x - player[0];
  const dz = target.z - player[2];
  const heading = (Math.atan2(-dx, -dz) * 180) / Math.PI;
  const turn = ((((heading - yaw + 180) % 360) + 360) % 360) - 180;
  const step = ((Math.round(turn / 45) % COMPASS_ARROWS.length) + COMPASS_ARROWS.length) % COMPASS_ARROWS.length;
  out.arrow = COMPASS_ARROWS[step] ?? COMPASS_ARROWS[0];
  out.metres = Math.round(Math.hypot(dx, dz) / UNITS_PER_METRE);
  return out;
}
