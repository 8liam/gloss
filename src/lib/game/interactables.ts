import type { AreaId, EntityOf, Level, Vec3Tuple } from '../contracts';
import type { GameSim } from '../sim';
import { QUEST_EVENT_PREFIX, TALK_EVENT_PREFIX, type NpcPlacement, type StoryRuntime } from '../story';
import { distance3, distanceXZ } from '../../utils/math/tuple';
import { NPC_TALK } from './game.config';
import type { Interactable } from './game.types';

interface NpcTarget {
  readonly entity: EntityOf<'npc'>;
  readonly placement: NpcPlacement | undefined;
}

/** NPCs of a level, joined with their story placement (which carries `offersQuestId`). */
export function npcTargets(level: Level, area: AreaId, placements: readonly NpcPlacement[]): NpcTarget[] {
  return level.entities.flatMap((e) =>
    e.type === 'npc' ? [{ entity: e, placement: placements.find((p) => p.area === area && p.entityId === e.id) }] : [],
  );
}

/**
 * The event an NPC answers with now: `quest:<id>` while its offered quest is
 * available, else `talk:<dialogueId>`, else null (ambient-only NPCs).
 */
export function npcEvent(target: NpcTarget, story: StoryRuntime): string | null {
  const offered = target.placement?.offersQuestId;
  if (offered && story.availableQuests().some((q) => q.id === offered)) return `${QUEST_EVENT_PREFIX}${offered}`;
  const dialogueId = target.placement?.dialogueId ?? target.entity.dialogueId;
  return dialogueId ? `${TALK_EVENT_PREFIX}${dialogueId}` : null;
}

/** Player hull centre, the point GameSim measures interact radii from. */
export function hullCentre(sim: GameSim): Vec3Tuple {
  const c = sim.player;
  return [c.origin.x, c.origin.y + (c.mins.y + c.maxs.y) / 2, c.origin.z];
}

export function feet(sim: GameSim): Vec3Tuple {
  const o = sim.player.origin;
  return [o.x, o.y, o.z];
}

/** Interact entities in range, by GameSim's own rule. GameSim emits their `interact` itself. */
export function interactEntitiesInRange(sim: GameSim): Interactable[] {
  const centre = hullCentre(sim);
  const at = feet(sim);
  return sim.level.entities.flatMap((e) =>
    e.type === 'interact' && distance3(centre, e.position) <= e.radius
      ? [{ kind: 'interact' as const, entityId: e.id, event: e.event, position: e.position, distance: distanceXZ(at, e.position) }]
      : [],
  );
}

/** NPCs in talk range that would answer a press right now. */
export function npcsInRange(sim: GameSim, npcs: readonly NpcTarget[], story: StoryRuntime): Interactable[] {
  const at = feet(sim);
  return npcs.flatMap((target) => {
    const position = target.entity.position;
    const distance = distanceXZ(at, position);
    if (distance > NPC_TALK.radius || Math.abs(at[1] - position[1]) > NPC_TALK.height) return [];
    const event = npcEvent(target, story);
    return event ? [{ kind: 'npc' as const, entityId: target.entity.id, event, position, distance }] : [];
  });
}

export function nearest(list: readonly Interactable[]): Interactable | null {
  return list.reduce<Interactable | null>((best, i) => (best === null || i.distance < best.distance ? i : best), null);
}
