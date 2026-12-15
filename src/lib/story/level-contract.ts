import type { AreaId } from '../contracts';
import { getStoryData, type StoryData } from './story-data';
import type { NpcPlacement } from './story-data.schema';
import { QUEST_EVENT_PREFIX, TALK_EVENT_PREFIX } from './story.config';

export interface ContractTrigger {
  triggerId: string;
  /** Set for 'event' triggers: the string to put in the trigger's `event` field. */
  event?: string;
  usedBy: string;
}

export interface ContractDelivery {
  deliveryId: string;
  parSeconds: number;
  questId: string;
}

export interface ContractRoute {
  routeId: string;
  /** Par from a finish-route objective, when one exists. */
  parSeconds: number | null;
  /** True when a quest races a ghost on it. */
  ghost: boolean;
  questId: string;
}

/** Every id a level must provide so the story can run in it. */
export interface LevelContract {
  area: AreaId;
  triggers: ContractTrigger[];
  deliveries: ContractDelivery[];
  routes: ContractRoute[];
  fish: string[];
  gadgets: string[];
  wallpapers: string[];
  npcs: NpcPlacement[];
  /** Strings `interact` and `trigger/entered` events must carry in `event`. */
  interactEvents: string[];
}

/** Derive an area's level contract from the story data, so docs and levels never drift from quests. */
export function levelContract(area: AreaId, data: StoryData = getStoryData()): LevelContract {
  const quests = data.quests.filter((q) => q.area === area);
  const triggers: ContractTrigger[] = [];
  const deliveries: ContractDelivery[] = [];
  const routes = new Map<string, ContractRoute>();
  const items = { fish: new Set<string>(), gadget: new Set<string>(), wallpaper: new Set<string>() };

  quests.forEach((quest) =>
    quest.objectives.forEach((objective) => {
      switch (objective.kind) {
        case 'reach':
          triggers.push({ triggerId: objective.triggerId, usedBy: quest.id });
          return;
        case 'deliver':
          deliveries.push({ deliveryId: objective.deliveryId, parSeconds: objective.parSeconds, questId: quest.id });
          return;
        case 'finish-route':
        case 'beat-ghost': {
          const route = routes.get(objective.routeId) ?? {
            routeId: objective.routeId,
            parSeconds: null,
            ghost: false,
            questId: quest.id,
          };
          if (objective.kind === 'finish-route') route.parSeconds = objective.parSeconds;
          else route.ghost = true;
          routes.set(objective.routeId, route);
          return;
        }
        case 'collect':
          items[objective.itemKind].add(objective.itemId);
          return;
        default:
          return;
      }
    }),
  );

  data.dialogueTriggers
    .filter((t) => t.area === area)
    .forEach((t) => triggers.push({ triggerId: t.triggerId, event: `${TALK_EVENT_PREFIX}${t.dialogueId}`, usedBy: t.dialogueId }));

  const npcs = data.npcs.filter((n) => n.area === area);
  const interactEvents = [
    ...new Set([
      ...npcs.flatMap((n) => (n.dialogueId ? [`${TALK_EVENT_PREFIX}${n.dialogueId}`] : [])),
      ...npcs.flatMap((n) => (n.offersQuestId ? [`${QUEST_EVENT_PREFIX}${n.offersQuestId}`] : [])),
      ...triggers.flatMap((t) => (t.event ? [t.event] : [])),
    ]),
  ];

  return {
    area,
    triggers,
    deliveries,
    routes: [...routes.values()],
    fish: [...items.fish],
    gadgets: [...items.gadget],
    wallpapers: [...items.wallpaper],
    npcs,
    interactEvents,
  };
}
