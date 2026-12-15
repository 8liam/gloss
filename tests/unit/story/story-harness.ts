import { EventBus, createEmptySave, type GameEvent, type Objective, type Quest, type SaveData } from '../../../src/lib/contracts';
import { FINAL_CHOICE_ID, StoryRuntime, getStoryData } from '../../../src/lib/story';

const FAST_MARGIN_SECONDS = 1;
const GHOST_RUN_SECONDS = 10;
const PLAYTHROUGH_STEP_LIMIT = 1000;

export interface Harness {
  save: SaveData;
  bus: EventBus;
  runtime: StoryRuntime;
  events: GameEvent[];
}

/** Fresh save, a bus that rethrows listener errors, and a runtime that waits for dialogue/ended like a real dialogue box. */
export function createHarness(save: SaveData = createEmptySave(), seed?: number): Harness {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((event) => events.push(event));
  const runtime = new StoryRuntime(save, bus, { autoEndDialogue: false, ...(seed === undefined ? {} : { seed }) });
  return { save, bus, runtime, events };
}

/** The event a player would cause to satisfy an objective. */
export function eventFor(objective: Objective, finalChoice: string): GameEvent {
  switch (objective.kind) {
    case 'reach':
      return { type: 'trigger/entered', triggerId: objective.triggerId };
    case 'talk':
      return { type: 'dialogue/ended', dialogueId: objective.dialogueId };
    case 'deliver':
      return { type: 'orb/delivered', deliveryId: objective.deliveryId, seconds: objective.parSeconds - FAST_MARGIN_SECONDS };
    case 'collect':
      return { type: 'collectible/found', kind: objective.itemKind, itemId: objective.itemId };
    case 'restore':
      return { type: 'area/restored', area: objective.area, percent: objective.percent };
    case 'finish-route':
      return {
        type: 'route/finished',
        routeId: objective.routeId,
        seconds: objective.parSeconds - FAST_MARGIN_SECONDS,
        beatGhost: null,
      };
    case 'beat-ghost':
      return { type: 'route/finished', routeId: objective.routeId, seconds: GHOST_RUN_SECONDS, beatGhost: true };
    case 'choose':
      return { type: 'choice/made', choiceId: objective.choiceId, option: objective.choiceId === FINAL_CHOICE_ID ? finalChoice : 'yes' };
  }
}

export interface PlaythroughOptions {
  finalChoice: 'archive' | 'update';
  /** Play side quests too, before the main quest of each chapter. */
  includeSide: boolean;
  /** Objectives to never satisfy, e.g. one fish. */
  skip?: (objective: Objective) => boolean;
}

/** Play the game from the story's point of view by emitting what each open objective needs. */
export function playthrough(h: Harness, options: PlaythroughOptions): void {
  const data = getStoryData();
  const allowed = (quest: Quest): boolean => options.includeSide || quest.kind === 'main';
  for (let step = 0; step < PLAYTHROUGH_STEP_LIMIT; step++) {
    const open = [
      ...h.runtime.activeObjectives().map((a) => ({ questId: a.questId, objective: a.objective })),
      ...h.runtime.availableQuests().flatMap((q) => (q.objectives[0] ? [{ questId: q.id, objective: q.objectives[0] }] : [])),
    ]
      .map((entry) => ({ ...entry, quest: data.quests.find((q) => q.id === entry.questId) }))
      .filter((e): e is { questId: string; objective: Objective; quest: Quest } => e.quest !== undefined && allowed(e.quest))
      .filter((e) => !(options.skip?.(e.objective) ?? false));
    const next = open.find((e) => e.quest.kind !== 'main') ?? open[0];
    if (!next) return;
    h.bus.emit({ type: 'area/entered', area: next.quest.area });
    h.bus.emit(eventFor(next.objective, options.finalChoice));
  }
  throw new Error('playthrough did not settle');
}
