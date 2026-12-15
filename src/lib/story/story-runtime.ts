import {
  AREA_IDS,
  HUB_AREA_ID,
  type AreaId,
  type Dialogue,
  type EndingId,
  type EndingRule,
  type EventBus,
  type GameEvent,
  type Objective,
  type Quest,
  type SaveData,
} from '../contracts';
import { getStoryData, type StoryData } from './story-data';
import type { PipSituation } from './story-data.schema';
import { StoryRng, streamSeed } from './story-rng';
import type { ActiveObjective, StoryRuntimeOptions } from './story-runtime.types';
import {
  AREA_ID_PREFIX,
  DEFAULT_STORY_SEED,
  EPILOGUE_DIALOGUE_PREFIX,
  FINAL_CHOICE_FLAG,
  FINAL_CHOICE_ID,
  HUB_STARTING_RESTORED_PERCENT,
  MAX_RESTORED_PERCENT,
  MIN_RESTORED_PERCENT,
  QUEST_EVENT_PREFIX,
  QUEST_PROGRESS_FLAG_PREFIX,
  TALK_EVENT_PREFIX,
  TALK_SEEN_FLAG_PREFIX,
} from './story.config';

type AreaProgress = NonNullable<SaveData['areas'][AreaId]>;

/**
 * Headless story runtime. Listens to GameEvents, moves quests through
 * locked, available, active and completed, advances chapters, applies
 * rewards to the save (mutated in place), plays dialogue and decides the
 * ending. Objectives within a quest complete in order; progress persists as
 * save flags so a reloaded save resumes where it stopped.
 *
 * Dialogue UI contract, in event order:
 * 1. A dialogue starts from `startDialogue(id)`, or an `interact` or
 *    `trigger/entered` with event `talk:<id>`. The runtime emits one
 *    `dialogue/line` per line. `playingDialogue()` and `getDialogue(id)` give
 *    the dialogue box the id, lines and optional choice.
 * 2. No choice: the dialogue box emits `dialogue/ended` when the player closes
 *    it (or the runtime emits it at once when `autoEndDialogue` is set).
 * 3. Choice: after the last line the dialogue box shows
 *    `getDialogue(id).choice` and emits `choice/made`. The runtime then emits
 *    `dialogue/ended` itself. It never auto-ends a dialogue with a choice.
 *
 * Quest offers: an NPC placement with `offersQuestId` makes the sim emit
 * `interact` with event `quest:<id>` while `availableQuests()` includes that
 * quest, and `talk:<dialogueId>` otherwise. Starting a quest this way plays
 * its first objective's dialogue when that objective is a talk.
 *
 * Talk triggers (`trigger/entered`) play a dialogue the first time, then
 * only while it is a current talk objective. `interact` always plays.
 *
 * Ghosts: the sim owns ghost existence. `route/finished.beatGhost` is null
 * when no ghost was loaded, so `beat-ghost` objectives wait for a run with
 * one. The ghost store's writer keeps `save.ghostRoutes` in step; the story
 * only reads `beatGhost`.
 *
 * Best times and deliveries file under the area that owns the route or
 * delivery id in quest data, then the id's area prefix, then
 * `save.currentArea`.
 */
export class StoryRuntime {
  private readonly data: StoryData;
  private readonly seed: number;
  private readonly streams = new Map<string, StoryRng>();
  private readonly autoEndDialogue: boolean;
  private readonly unsubscribe: () => void;
  private readonly inbox: GameEvent[] = [];
  private readonly lastPick = new Map<string, number>();
  private readonly maxChapter: number;
  /** Area of every route and delivery id named in quest data. */
  private readonly timedAreas = new Map<string, AreaId>();
  /** Choice id to the dialogue that offered it, until the choice is made. */
  private readonly awaitingChoice = new Map<string, string>();
  private playing: string | null = null;
  private busy = false;

  constructor(
    readonly save: SaveData,
    private readonly bus: EventBus,
    options: StoryRuntimeOptions = {},
  ) {
    this.data = options.data ?? getStoryData();
    this.seed = options.seed ?? DEFAULT_STORY_SEED;
    this.autoEndDialogue = options.autoEndDialogue ?? false;
    this.maxChapter = Math.max(...this.data.quests.map((q) => q.chapter));
    this.data.quests.forEach((quest) =>
      quest.objectives.forEach((o) => {
        if (o.kind === 'deliver') this.timedAreas.set(o.deliveryId, o.area);
        if (o.kind === 'finish-route' || o.kind === 'beat-ghost') this.timedAreas.set(o.routeId, o.area);
      }),
    );

    this.area(HUB_AREA_ID).restoredPercent = HUB_STARTING_RESTORED_PERCENT;
    this.area(HUB_AREA_ID).unlocked = true;

    this.unsubscribe = bus.onAny((event) => this.receive(event));
    this.run(() => this.settle());
  }

  /** Stop listening. The save keeps every change made so far. */
  dispose(): void {
    this.unsubscribe();
  }

  availableQuests(): Quest[] {
    return this.data.quests.filter((q) => this.status(q) === 'available');
  }

  activeQuests(): Quest[] {
    return this.data.quests.filter((q) => this.status(q) === 'active');
  }

  /** The current objective of every active quest. */
  activeObjectives(): ActiveObjective[] {
    return this.activeQuests().flatMap((quest) => {
      const objectiveIndex = this.currentObjectiveIndex(quest);
      const objective = objectiveIndex === null ? undefined : quest.objectives[objectiveIndex];
      return objective && objectiveIndex !== null ? [{ questId: quest.id, objectiveIndex, objective }] : [];
    });
  }

  /** Start an available quest. Returns false when it is locked, active or done. */
  startQuest(questId: string): boolean {
    const quest = this.data.quests.find((q) => q.id === questId);
    if (!quest || this.status(quest) !== 'available') return false;
    this.run(() => {
      this.start(quest);
      this.settle();
    });
    return true;
  }

  /** A dialogue's lines and optional choice. Null for an unknown id. */
  getDialogue(dialogueId: string): Dialogue | null {
    return this.data.dialogues.find((d) => d.id === dialogueId) ?? null;
  }

  /** The dialogue whose lines were emitted last and has not ended yet. */
  playingDialogue(): Dialogue | null {
    return this.playing === null ? null : this.getDialogue(this.playing);
  }

  /**
   * Emit a dialogue's lines. A dialogue with a choice stays open until
   * `choice/made`, then the runtime emits `dialogue/ended`. Returns false for
   * an unknown id.
   */
  startDialogue(dialogueId: string): boolean {
    const dialogue = this.getDialogue(dialogueId);
    if (!dialogue) return false;
    this.playing = dialogueId;
    this.save.flags[`${TALK_SEEN_FLAG_PREFIX}${dialogueId}`] = true;
    if (dialogue.choice) this.awaitingChoice.set(dialogue.choice.choiceId, dialogueId);
    dialogue.lines.forEach((line) => this.bus.emit({ type: 'dialogue/line', speaker: line.speaker, text: line.text }));
    if (this.autoEndDialogue && !dialogue.choice) this.bus.emit({ type: 'dialogue/ended', dialogueId });
    return true;
  }

  /** A citizen line for an ambient set: warm when glossy, a toast when flat. Null for an unknown set. */
  ambientLine(ambientId: string, flat: boolean): string | null {
    const set = this.data.ambient.find((a) => a.id === ambientId);
    if (!set) return null;
    return this.pick(`ambient:${ambientId}:${flat ? 'flat' : 'glossy'}`, flat ? set.flat : set.glossy);
  }

  pipLine(situation: PipSituation): string {
    return this.pick(`pip:${situation}`, this.data.pipLines[situation]);
  }

  /** The ending the save qualifies for now, highest priority first. Null when none qualifies. */
  decideEnding(): EndingId | null {
    const qualifying = this.data.endingRules.filter((rule) => this.qualifies(rule));
    const best = qualifying.reduce<EndingRule | null>(
      (top, rule) => (top === null || rule.priority > top.priority ? rule : top),
      null,
    );
    return best?.ending ?? null;
  }

  // Event handling

  /** Events emitted while handling (including our own) queue up and run after, in order. */
  private receive(event: GameEvent): void {
    this.inbox.push(event);
    if (!this.busy) this.run(() => {});
  }

  private run(work: () => void): void {
    if (this.busy) {
      work();
      return;
    }
    this.busy = true;
    try {
      work();
      for (let next = this.inbox.shift(); next; next = this.inbox.shift()) this.handle(next);
    } finally {
      this.busy = false;
    }
  }

  private handle(event: GameEvent): void {
    switch (event.type) {
      case 'area/entered':
        this.save.currentArea = event.area;
        this.area(event.area).unlocked = true;
        this.settle();
        return;
      case 'area/restored': {
        const area = this.area(event.area);
        const percent = Math.min(MAX_RESTORED_PERCENT, Math.max(MIN_RESTORED_PERCENT, event.percent));
        area.restoredPercent = Math.max(area.restoredPercent, percent);
        this.progress(event);
        return;
      }
      case 'trigger/entered':
        this.storyEvent(event.event, true);
        this.progress(event);
        return;
      case 'interact':
        this.storyEvent(event.event, false);
        this.progress(event);
        return;
      case 'orb/delivered':
        this.recordBest(this.area(this.timedArea(event.deliveryId)).bestDeliveries, event.deliveryId, event.seconds);
        this.progress(event);
        return;
      case 'route/finished':
        this.recordBest(this.area(this.timedArea(event.routeId)).bestTimes, event.routeId, event.seconds);
        this.progress(event);
        return;
      case 'collectible/found':
        this.addUnique(this.collection(event.kind), [event.itemId]);
        this.progress(event);
        return;
      case 'dialogue/ended':
        if (this.playing === event.dialogueId) this.playing = null;
        [...this.awaitingChoice].forEach(([choiceId, dialogueId]) => {
          if (dialogueId === event.dialogueId) this.awaitingChoice.delete(choiceId);
        });
        this.progress(event);
        return;
      case 'choice/made': {
        const final = event.choiceId === FINAL_CHOICE_ID;
        // The ending is final: a replayed final choice must not rewrite the save or announce again.
        if (final && this.save.ending !== null) return;
        this.save.choices[event.choiceId] = event.option;
        if (final) this.save.flags[FINAL_CHOICE_FLAG] = true;
        this.progress(event);
        const offeredBy = this.awaitingChoice.get(event.choiceId);
        if (offeredBy !== undefined) {
          this.awaitingChoice.delete(event.choiceId);
          this.bus.emit({ type: 'dialogue/ended', dialogueId: offeredBy });
        }
        if (final) this.finish();
        return;
      }
      case 'flattener/touched':
        this.bus.emit({ type: 'dialogue/line', speaker: 'pip', text: this.pipLine('strike') });
        return;
      default:
        return;
    }
  }

  private storyEvent(name: string | undefined, fromTrigger: boolean): void {
    if (name?.startsWith(TALK_EVENT_PREFIX)) {
      const dialogueId = name.slice(TALK_EVENT_PREFIX.length);
      const seen = this.save.flags[`${TALK_SEEN_FLAG_PREFIX}${dialogueId}`] === true;
      if (!fromTrigger || !seen || this.isCurrentTalk(dialogueId)) this.startDialogue(dialogueId);
    } else if (name?.startsWith(QUEST_EVENT_PREFIX)) {
      const quest = this.data.quests.find((q) => q.id === name.slice(QUEST_EVENT_PREFIX.length));
      if (!quest || this.status(quest) !== 'available') return;
      this.start(quest);
      const index = this.currentObjectiveIndex(quest);
      const objective = index === null ? undefined : quest.objectives[index];
      if (this.status(quest) === 'active' && objective?.kind === 'talk') this.startDialogue(objective.dialogueId);
    }
  }

  /** True when a talk objective for this dialogue is current, or opens an available quest. */
  private isCurrentTalk(dialogueId: string): boolean {
    const current = [
      ...this.activeObjectives().map((a) => a.objective),
      ...this.availableQuests().flatMap((q) => (q.objectives[0] ? [q.objectives[0]] : [])),
    ];
    return current.some((o) => o.kind === 'talk' && o.dialogueId === dialogueId);
  }

  /** Decide and announce the ending once. Later calls do nothing. */
  private finish(): void {
    if (this.save.ending !== null) return;
    const ending = this.decideEnding();
    if (ending === null) return;
    this.save.ending = ending;
    this.addUnique(this.save.endingsSeen, [ending]);
    this.bus.emit({ type: 'ending/reached', ending });
    this.startDialogue(`${EPILOGUE_DIALOGUE_PREFIX}${ending}`);
  }

  // Quests

  private status(quest: Quest): SaveData['quests'][string] {
    return this.save.quests[quest.id] ?? 'locked';
  }

  /** Apply one event to every quest that was open before it arrived, then settle. */
  private progress(event: GameEvent): void {
    const open = this.data.quests.filter((q) => {
      const status = this.status(q);
      return status === 'active' || status === 'available';
    });
    open.forEach((quest) => {
      const index = this.currentObjectiveIndex(quest);
      const objective = index === null ? undefined : quest.objectives[index];
      if (index === null || !objective || !this.matches(objective, event)) return;
      if (this.status(quest) === 'available') this.start(quest);
      // Starting can complete or advance the quest from save state; never mark twice or after completion.
      if (this.status(quest) !== 'active' || this.currentObjectiveIndex(quest) !== index) return;
      this.mark(quest, index);
      this.advance(quest);
    });
    this.settle();
  }

  private start(quest: Quest): void {
    this.save.quests[quest.id] = 'active';
    this.bus.emit({ type: 'quest/started', questId: quest.id });
    this.advance(quest);
  }

  /** Repeat until stable: refresh availability, auto-start main quests, apply objectives the save already meets. */
  private settle(): void {
    let changed = true;
    while (changed) {
      changed = this.refreshAvailability();
      this.data.quests.forEach((quest) => {
        const status = this.status(quest);
        if (status === 'available') {
          const first = quest.objectives[0];
          if (quest.kind === 'main' || (first && this.satisfiedByState(first))) {
            this.start(quest);
            changed = true;
          }
        } else if (status === 'active' && this.advance(quest)) changed = true;
      });
    }
  }

  private refreshAvailability(): boolean {
    let changed = false;
    this.data.quests.forEach((quest) => {
      const status = this.status(quest);
      if (status === 'active' || status === 'completed') return;
      const open =
        this.save.chapter >= quest.chapter &&
        this.area(quest.area).unlocked &&
        quest.prerequisites.every((id) => this.save.quests[id] === 'completed');
      const next = open ? 'available' : 'locked';
      if (this.save.quests[quest.id] !== next) this.save.quests[quest.id] = next;
      if (status !== next) changed = true;
    });
    return changed;
  }

  /** Mark every leading objective the save already satisfies. Completes the quest when none remain. */
  private advance(quest: Quest): boolean {
    let changed = false;
    for (let index = this.currentObjectiveIndex(quest); index !== null; index = this.currentObjectiveIndex(quest)) {
      const objective = quest.objectives[index];
      if (!objective || !this.satisfiedByState(objective)) break;
      this.mark(quest, index);
      changed = true;
    }
    if (this.currentObjectiveIndex(quest) === null && this.status(quest) === 'active') {
      this.complete(quest);
      changed = true;
    }
    return changed;
  }

  private complete(quest: Quest): void {
    this.save.quests[quest.id] = 'completed';
    this.addUnique(this.save.fish, quest.rewards.fish);
    this.addUnique(this.save.gadgets, quest.rewards.gadgets);
    this.addUnique(this.save.wallpapers, quest.rewards.wallpapers);
    quest.rewards.flags.forEach((flag) => (this.save.flags[flag] = true));
    quest.rewards.unlockAreas.forEach((area) => (this.area(area).unlocked = true));
    this.bus.emit({ type: 'quest/completed', questId: quest.id });
    this.advanceChapter();
  }

  /** The chapter moves on once every main quest of the current chapter is complete. */
  private advanceChapter(): void {
    const mainsDone = (chapter: number): boolean => {
      const mains = this.data.quests.filter((q) => q.kind === 'main' && q.chapter === chapter);
      return mains.length > 0 && mains.every((q) => this.status(q) === 'completed');
    };
    while (this.save.chapter < this.maxChapter && mainsDone(this.save.chapter)) this.save.chapter += 1;
  }

  private progressKey(quest: Quest, index: number): string {
    return `${QUEST_PROGRESS_FLAG_PREFIX}${quest.id}:${index}`;
  }

  private currentObjectiveIndex(quest: Quest): number | null {
    const index = quest.objectives.findIndex((_, i) => this.save.flags[this.progressKey(quest, i)] !== true);
    return index === -1 ? null : index;
  }

  private mark(quest: Quest, index: number): void {
    const key = this.progressKey(quest, index);
    if (this.save.flags[key] === true) return;
    this.save.flags[key] = true;
    this.bus.emit({ type: 'quest/progress', questId: quest.id, objectiveIndex: index });
  }

  private matches(objective: Objective, event: GameEvent): boolean {
    switch (objective.kind) {
      case 'reach':
        return event.type === 'trigger/entered' && event.triggerId === objective.triggerId;
      case 'talk':
        return event.type === 'dialogue/ended' && event.dialogueId === objective.dialogueId;
      case 'deliver':
        return event.type === 'orb/delivered' && event.deliveryId === objective.deliveryId;
      case 'collect':
        return event.type === 'collectible/found' && event.kind === objective.itemKind && event.itemId === objective.itemId;
      case 'restore':
        return event.type === 'area/restored' && event.area === objective.area && event.percent >= objective.percent;
      case 'finish-route':
        return event.type === 'route/finished' && event.routeId === objective.routeId;
      case 'beat-ghost':
        return event.type === 'route/finished' && event.routeId === objective.routeId && event.beatGhost === true;
      case 'choose':
        return event.type === 'choice/made' && event.choiceId === objective.choiceId;
    }
  }

  /** Objectives the save can already prove, so order of play does not strand a quest. */
  private satisfiedByState(objective: Objective): boolean {
    switch (objective.kind) {
      case 'restore':
        return (this.save.areas[objective.area]?.restoredPercent ?? 0) >= objective.percent;
      case 'collect':
        return this.collection(objective.itemKind).includes(objective.itemId);
      case 'choose':
        return this.save.choices[objective.choiceId] !== undefined;
      default:
        return false;
    }
  }

  // Endings

  private qualifies(rule: EndingRule): boolean {
    const flags = rule.requiresFlags.every((flag) => this.save.flags[flag] === true);
    const areas = AREA_IDS.every(
      (id) => (this.save.areas[id]?.restoredPercent ?? 0) >= rule.requiresAllAreasRestored,
    );
    const fish = rule.requiresFishIds.every((id) => this.save.fish.includes(id));
    const choice = !rule.choice || this.save.choices[rule.choice.choiceId] === rule.choice.choiceValue;
    return flags && areas && fish && choice;
  }

  // Save helpers

  private area(id: AreaId): AreaProgress {
    const existing = this.save.areas[id];
    if (existing) return existing;
    const created: AreaProgress = { unlocked: false, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    this.save.areas[id] = created;
    return created;
  }

  private collection(kind: 'fish' | 'gadget' | 'wallpaper'): string[] {
    if (kind === 'fish') return this.save.fish;
    if (kind === 'gadget') return this.save.gadgets;
    return this.save.wallpapers;
  }

  private addUnique<T>(list: T[], items: readonly T[]): void {
    items.forEach((item) => {
      if (!list.includes(item)) list.push(item);
    });
  }

  /** The area a route or delivery belongs to: quest data, then id prefix, then the current area. */
  private timedArea(id: string): AreaId {
    return (
      this.timedAreas.get(id) ??
      AREA_IDS.find((area) => id.startsWith(`${AREA_ID_PREFIX[area]}-`)) ??
      this.save.currentArea
    );
  }

  private recordBest(times: Record<string, number>, id: string, seconds: number): void {
    if (seconds <= 0) return;
    const best = times[id];
    if (best === undefined || seconds < best) times[id] = seconds;
  }

  /**
   * Seeded pick that never repeats the previous pick from the same pool. Each
   * key has its own stream seeded from hash(seed, key), so a key's sequence
   * does not depend on calls made for other keys.
   */
  private pick(key: string, pool: readonly string[]): string {
    let stream = this.streams.get(key);
    if (!stream) {
      stream = new StoryRng(streamSeed(this.seed, key));
      this.streams.set(key, stream);
    }
    let index = Math.floor(stream.next() * pool.length);
    if (pool.length > 1 && index === this.lastPick.get(key)) index = (index + 1) % pool.length;
    this.lastPick.set(key, index);
    const line = pool[index];
    if (line === undefined) throw new Error(`Empty line pool "${key}"`);
    return line;
  }
}
