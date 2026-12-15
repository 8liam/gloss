import {
  createEmptySave,
  EMPTY_INPUT_FRAME,
  EventBus,
  HUB_AREA_ID,
  PHYSICS_DT,
  type AreaId,
  type Dialogue,
  type EndingId,
  type GameEvent,
  type InputFrame,
  type SaveData,
} from '../contracts';
import { GameSim } from '../sim';
import { getStoryData, levelContract, StoryRuntime } from '../story';
import { AUTOSAVE_PRIORITY, DIALOGUE_BLOCKS_MOVEMENT, MAX_RESTORED_PERCENT } from './game.config';
import type {
  AutosaveReason,
  DashGhostSource,
  EnterAreaOptions,
  GameSessionOptions,
  Interactable,
  LevelSource,
  SaveSink,
  SessionState,
} from './game.types';
import { sharedDashGhosts } from './ghosts/dash-ghost';
import { MemoryGhostStore, type GhostStore } from './ghosts/ghost-store';
import { interactEntitiesInRange, nearest, npcsInRange, npcTargets } from './interactables';

type AreaProgress = NonNullable<SaveData['areas'][AreaId]>;

function contractGhostRoutes(area: AreaId): string[] {
  return levelContract(area).routes.flatMap((r) => (r.ghost ? [r.routeId] : []));
}

/**
 * Headless game glue. Owns the EventBus, the save, the StoryRuntime and the
 * current GameSim, and wires them: area switching, NPC talk, dialogue
 * choices, Dash's ghosts, autosave and the ending. Node-safe: no DOM, no
 * renderer, no storage. Every public call flushes at most one autosave.
 */
export class GameSession {
  readonly bus: EventBus;
  readonly save: SaveData;
  readonly story: StoryRuntime;
  private readonly levels: LevelSource;
  private readonly sink: SaveSink | null;
  private readonly ghostStore: GhostStore;
  private readonly dashGhosts: DashGhostSource;
  private readonly ghostRoutesFor: (area: AreaId) => readonly string[];
  private readonly npcPlacements = getStoryData().npcs;
  private readonly unsubscribe: (() => void)[] = [];
  private current: GameSim | null = null;
  private npcs: ReturnType<typeof npcTargets> = [];
  private pendingArea: AreaId | null = null;
  private pendingSave: AutosaveReason | null = null;
  private interactHeld = false;
  /** Set when a dialogue closes; interact stays dead until the key is released, so closing with it never re-opens. */
  private interactMuted = false;
  private pausedState = false;
  private sessionState: SessionState = 'playing';
  private endingId: EndingId | null = null;

  constructor(options: GameSessionOptions) {
    this.levels = options.levels;
    this.save = options.save ?? createEmptySave();
    this.bus = options.bus ?? new EventBus();
    this.sink = options.sink ?? null;
    this.ghostStore = options.ghostStore ?? new MemoryGhostStore();
    this.dashGhosts = options.dashGhosts ?? sharedDashGhosts;
    this.ghostRoutesFor = options.ghostRoutes ?? contractGhostRoutes;
    if (this.save.ending !== null) {
      this.sessionState = 'ending';
      this.endingId = this.save.ending;
    }
    this.story = new StoryRuntime(this.save, this.bus, {
      autoEndDialogue: false,
      ...(options.storySeed === undefined ? {} : { seed: options.storySeed }),
    });
    this.listen();
  }

  /** Stop listening. The save keeps every change made so far. */
  dispose(): void {
    this.unsubscribe.forEach((off) => off());
    this.story.dispose();
  }

  get sim(): GameSim | null {
    return this.current;
  }

  get area(): AreaId | null {
    return this.current?.level.id ?? null;
  }

  get state(): SessionState {
    return this.sessionState;
  }

  /** The ending reached, for the credits screen. Null while playing. */
  get ending(): EndingId | null {
    return this.endingId;
  }

  get paused(): boolean {
    return this.pausedState;
  }

  /** The hub is always open. Other areas open through quest rewards. */
  isUnlocked(area: AreaId): boolean {
    return area === HUB_AREA_ID || this.save.areas[area]?.unlocked === true;
  }

  /**
   * Load an unlocked area and spawn at its spawn, or at the saved checkpoint
   * with `resume`. Returns false when the area is locked. Throws when it has
   * no level.
   */
  enterArea(area: AreaId, options: EnterAreaOptions = {}): boolean {
    if (!this.isUnlocked(area)) return false;
    if (!this.levels.has(area)) throw new Error(`No level for area "${area}"`);
    const level = this.levels.get(area);
    const resume = options.resume === true && this.save.currentArea === area;
    const sim = new GameSim(level, this.bus, {
      checkpointId: resume ? this.save.lastCheckpointId : null,
      foundItemIds: [...this.save.fish, ...this.save.gadgets, ...this.save.wallpapers],
    });
    sim.paused = this.pausedState;
    this.current = sim;
    this.npcs = npcTargets(level, area, this.npcPlacements);
    this.pendingArea = null;
    this.interactHeld = false;
    this.save.currentArea = area;
    if (!resume) this.save.lastCheckpointId = null;
    this.loadDashGhosts(sim);
    this.requestSave('area');
    this.flushSave();
    return true;
  }

  /** Continue a loaded save where it stopped: its current area, at its last checkpoint. */
  resume(): boolean {
    return this.enterArea(this.save.currentArea, { resume: true });
  }

  /** One fixed tick: input to the sim, then the glue. */
  step(input: InputFrame): void {
    const sim = this.requireSim();
    const blocked = DIALOGUE_BLOCKS_MOVEMENT && this.story.playingDialogue() !== null;
    if (!input.interact) this.interactMuted = false;
    const interact = input.interact && !blocked && !this.interactMuted;
    const frame: InputFrame = blocked ? { ...EMPTY_INPUT_FRAME, yaw: input.yaw, pitch: input.pitch } : { ...input, interact };
    const edge = interact && !this.interactHeld;
    this.interactHeld = interact;
    sim.step(frame);
    if (!sim.paused) {
      this.save.playtimeSeconds += PHYSICS_DT;
      this.syncRestored(sim);
      if (edge) this.interactNpc(sim);
    }
    const target = this.pendingArea;
    this.pendingArea = null;
    if (target !== null && target !== sim.level.id) this.enterArea(target);
    this.flushSave();
  }

  /** What a press of interact would talk to or use right now, for the HUD prompt. Null when nothing. */
  nearbyInteractable(): Interactable | null {
    const sim = this.current;
    if (!sim) return null;
    return nearest([...interactEntitiesInRange(sim), ...npcsInRange(sim, this.npcs, this.story)]);
  }

  /** The dialogue on screen, with its lines and optional choice. */
  dialogue(): Dialogue | null {
    return this.story.playingDialogue();
  }

  /** Close the open dialogue when it has no choice: emits `dialogue/ended`. */
  closeDialogue(): boolean {
    const dialogue = this.story.playingDialogue();
    if (!dialogue || dialogue.choice) return false;
    this.bus.emit({ type: 'dialogue/ended', dialogueId: dialogue.id });
    this.flushSave();
    return true;
  }

  /**
   * Answer the open dialogue's choice: emits `choice/made`. The story then
   * records it and emits `dialogue/ended` itself (and `ending/reached` for
   * the final choice). False when no open dialogue offers this choice and option.
   */
  choose(choiceId: string, option: string): boolean {
    const choice = this.story.playingDialogue()?.choice;
    if (!choice || choice.choiceId !== choiceId || !choice.options.some((o) => o.value === option)) return false;
    this.bus.emit({ type: 'choice/made', choiceId, option });
    this.flushSave();
    return true;
  }

  /** Pause or resume. The sim emits `game/paused`; the state carries across area changes. */
  setPaused(paused: boolean): void {
    const changed = paused !== this.pausedState;
    this.pausedState = paused;
    if (this.current) this.current.setPaused(paused);
    else if (changed) this.bus.emit({ type: 'game/paused', paused });
  }

  /** The boot sequence finished: later launches may skip it. */
  markBootSeen(): void {
    if (this.save.bootSeen) return;
    this.save.bootSeen = true;
    this.requestSave('boot');
    this.flushSave();
  }

  // Glue

  private listen(): void {
    const on = this.unsubscribe;
    on.push(this.bus.on('area/exited', (e) => this.onAreaExited(e)));
    on.push(
      this.bus.on('checkpoint/reached', (e) => {
        this.save.lastCheckpointId = e.checkpointId;
        this.requestSave('checkpoint');
      }),
    );
    on.push(this.bus.on('quest/completed', () => this.requestSave('quest')));
    on.push(this.bus.on('dialogue/ended', () => (this.interactMuted = true)));
    on.push(this.bus.on('ending/reached', (e) => this.onEnding(e)));
    on.push(this.bus.on('route/finished', (e) => this.onRouteFinished(e)));
  }

  private onAreaExited(event: Extract<GameEvent, { type: 'area/exited' }>): void {
    // An exit to an area with no level is ignored, like a locked one: no switch, no throw.
    if (event.area !== this.area || !this.isUnlocked(event.target) || !this.levels.has(event.target)) return;
    this.pendingArea = event.target;
  }

  private onEnding(event: Extract<GameEvent, { type: 'ending/reached' }>): void {
    this.sessionState = 'ending';
    this.endingId = event.ending;
    this.save.ending = event.ending;
    if (!this.save.endingsSeen.includes(event.ending)) this.save.endingsSeen.push(event.ending);
    this.requestSave('ending');
  }

  /** Keep the player's best ghost per route, and `save.ghostRoutes` in step with the store. */
  private onRouteFinished(event: Extract<GameEvent, { type: 'route/finished' }>): void {
    const ghost = this.current?.lastGhost;
    if (!ghost || ghost.routeId !== event.routeId) return;
    const best = this.ghostStore.get(event.routeId);
    if (best && best.seconds <= ghost.seconds) return;
    this.ghostStore.put(ghost);
    if (!this.save.ghostRoutes.includes(event.routeId)) this.save.ghostRoutes.push(event.routeId);
  }

  /** Dash races every ghost route of the area from the first tick, so `route/started.ghost` is true. */
  private loadDashGhosts(sim: GameSim): void {
    const routes = new Set(sim.level.routes.map((r) => r.id));
    for (const routeId of this.ghostRoutesFor(sim.level.id)) {
      if (!routes.has(routeId)) continue;
      sim.setGhost(routeId, this.dashGhosts(sim.level, routeId));
    }
  }

  private syncRestored(sim: GameSim): void {
    const percent = sim.glossField.restoredPercent;
    if (!Number.isFinite(percent)) return;
    const area = this.areaProgress(sim.level.id);
    const clamped = Math.min(MAX_RESTORED_PERCENT, Math.max(0, percent));
    if (clamped > area.restoredPercent) area.restoredPercent = clamped;
  }

  private interactNpc(sim: GameSim): void {
    if (interactEntitiesInRange(sim).length > 0) return; // GameSim already answered this press.
    const target = nearest(npcsInRange(sim, this.npcs, this.story));
    if (target) this.bus.emit({ type: 'interact', entityId: target.entityId, event: target.event });
  }

  private areaProgress(area: AreaId): AreaProgress {
    const existing = this.save.areas[area];
    if (existing) return existing;
    const created: AreaProgress = { unlocked: false, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    this.save.areas[area] = created;
    return created;
  }

  private requireSim(): GameSim {
    if (!this.current) throw new Error('GameSession: call enterArea or resume before step');
    return this.current;
  }

  /** Remember the most important pending reason (AUTOSAVE_PRIORITY); one write per public call. */
  private requestSave(reason: AutosaveReason): void {
    if (this.pendingSave === null || AUTOSAVE_PRIORITY[reason] > AUTOSAVE_PRIORITY[this.pendingSave]) this.pendingSave = reason;
  }

  private flushSave(): void {
    const reason = this.pendingSave;
    if (reason === null) return;
    this.pendingSave = null;
    this.sink?.save(structuredClone(this.save), reason);
  }
}
