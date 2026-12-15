import {
  AREA_IDS,
  EMPTY_INPUT_FRAME,
  EventBus,
  LevelSchema,
  type AreaId,
  type GameEvent,
  type InputFrame,
  type Level,
  type Objective,
  type SaveData,
} from '../../../src/lib/contracts';
import type { AutosaveReason, LevelSource, SaveSink } from '../../../src/lib/game';
import { GameSession, MAX_RESTORED_PERCENT } from '../../../src/lib/game';
import { FINAL_CHOICE_ID, getStoryData } from '../../../src/lib/story';
import { FIXTURE_COURSE } from '../../fixtures/fixture-course';
import { eventFor } from '../story/story-harness';

const STORY_STEP_LIMIT = 1000;

/** The fixture course under every area id. `edit` may change each parsed level. */
export function fixtureLevels(edit?: (level: Level) => void): LevelSource {
  const cache = new Map<AreaId, Level>();
  return {
    has: () => true,
    get: (area) => {
      const cached = cache.get(area);
      if (cached) return cached;
      const level = LevelSchema.parse({ ...FIXTURE_COURSE, id: area });
      edit?.(level);
      cache.set(area, level);
      return level;
    },
  };
}

export class RecordingSink implements SaveSink {
  readonly calls: { data: SaveData; reason: AutosaveReason }[] = [];
  save(data: SaveData, reason: AutosaveReason): void {
    this.calls.push({ data, reason });
  }
  reasons(): AutosaveReason[] {
    return this.calls.map((c) => c.reason);
  }
}

export interface TestSession {
  session: GameSession;
  events: GameEvent[];
  sink: RecordingSink;
}

export function createSession(options: { save?: SaveData; levels?: LevelSource; ghostRoutes?: (area: AreaId) => readonly string[] } = {}): TestSession {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  const sink = new RecordingSink();
  const session = new GameSession({
    levels: options.levels ?? fixtureLevels(),
    bus,
    sink,
    ...(options.save ? { save: options.save } : {}),
    ...(options.ghostRoutes ? { ghostRoutes: options.ghostRoutes } : {}),
  });
  return { session, events, sink };
}

export function frame(overrides: Partial<InputFrame> = {}): InputFrame {
  return { ...EMPTY_INPUT_FRAME, ...overrides };
}

export function stepFor(session: GameSession, seconds: number, input: InputFrame = frame()): void {
  const ticks = Math.round(seconds * 64);
  for (let i = 0; i < ticks; i++) session.step(input);
}

export function ofType<T extends GameEvent['type']>(events: readonly GameEvent[], type: T): Extract<GameEvent, { type: T }>[] {
  return events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);
}

export interface StoryDriveOptions {
  finalChoice: 'archive' | 'update';
  includeSide: boolean;
  /** Emit area/restored 100 for every area before the final choice (the Fork condition). */
  restoreAll?: boolean;
  /** Stop once the save reaches this chapter. */
  untilChapter?: number;
}

/**
 * Play the story with no physics, through the session's own plumbing:
 * enterArea (unlock-gated) for each quest's area, startDialogue plus
 * closeDialogue or choose for talks, and bus events for everything else.
 */
export function driveStory(session: GameSession, options: StoryDriveOptions): void {
  const data = getStoryData();
  for (let step = 0; step < STORY_STEP_LIMIT; step++) {
    if (session.state === 'ending') return;
    if (options.untilChapter !== undefined && session.save.chapter >= options.untilChapter) return;
    const open = [
      ...session.story.activeObjectives().map((a) => ({ questId: a.questId, objective: a.objective })),
      ...session.story.availableQuests().flatMap((q) => (q.objectives[0] ? [{ questId: q.id, objective: q.objectives[0] }] : [])),
    ].flatMap((e) => {
      const quest = data.quests.find((q) => q.id === e.questId);
      return quest && (options.includeSide || quest.kind === 'main') ? [{ ...e, quest }] : [];
    });
    const next = open.find((e) => e.quest.kind !== 'main') ?? open[0];
    if (!next) return;
    if (session.area !== next.quest.area) {
      if (!session.enterArea(next.quest.area)) throw new Error(`area ${next.quest.area} locked for ${next.questId}`);
      session.step(frame());
    }
    satisfy(session, next.objective, options);
  }
  throw new Error('story drive did not settle');
}

function satisfy(session: GameSession, objective: Objective, options: StoryDriveOptions): void {
  if (objective.kind === 'talk') return talk(session, objective.dialogueId, options);
  if (objective.kind === 'choose') {
    const dialogue = getStoryData().dialogues.find((d) => d.choice?.choiceId === objective.choiceId);
    if (!dialogue) throw new Error(`no dialogue offers ${objective.choiceId}`);
    return talk(session, dialogue.id, options);
  }
  session.bus.emit(eventFor(objective, options.finalChoice));
}

function talk(session: GameSession, dialogueId: string, options: StoryDriveOptions): void {
  const dialogue = getStoryData().dialogues.find((d) => d.id === dialogueId);
  const choice = dialogue?.choice;
  if (choice?.choiceId === FINAL_CHOICE_ID && options.restoreAll)
    for (const area of AREA_IDS) session.bus.emit({ type: 'area/restored', area, percent: MAX_RESTORED_PERCENT });
  session.story.startDialogue(dialogueId);
  if (!choice) {
    if (!session.closeDialogue()) throw new Error(`could not close ${dialogueId}`);
    return;
  }
  const option = choice.choiceId === FINAL_CHOICE_ID ? options.finalChoice : choice.options[0]?.value;
  if (option === undefined || !session.choose(choice.choiceId, option)) throw new Error(`could not choose ${choice.choiceId}`);
}
