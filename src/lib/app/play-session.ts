import { createEmptySave, HUB_AREA_ID, type AreaId, type EventBus, type GameEvent, type InputFrame, type SaveData } from '../contracts';
import { freeRoamSave, GameSession, lockedExitHint, MemoryGhostStore, type DashGhostSource, type GhostStore, type Interactable, type LevelSource, type SaveSink } from '../game';
import { FixedStepLoop, type GameSim } from '../sim';
import { getStoryData, type PipSituation } from '../story';
import { APP_TEXT as T, PLAY_CONFIG as C } from './app.config';
import type { PlayMode } from './app.types';

const fill = (template: string, value: string): string => template.replace('{x}', value);

/** What the play session tells the page: Pip lines and toasts. */
export interface PlayNotify {
  pip(text: string): void;
  toast(text: string, title: 'quest' | 'dash'): void;
}

export interface PlaySessionOptions {
  readonly levels: LevelSource;
  /** Shared with the UI, audio and engine, so their listeners survive new sessions. */
  readonly bus: EventBus;
  readonly mode: PlayMode;
  /** The stored story save. Read once at start; free roam plays a copy and never writes it. */
  readonly storedSave: () => SaveData;
  /** Story autosaves. Not used in free roam. */
  readonly sink: SaveSink;
  /** The player's ghosts. Free roam keeps ghosts in memory only. */
  readonly ghosts: GhostStore;
  readonly notify: PlayNotify;
  /** Dash's ghosts. Tests pass `() => null` to skip autopilot generation. */
  readonly dashGhosts?: DashGhostSource;
}

/** Look angles to hand back to the input controller after a spawn, respawn or area change. */
export interface ViewSync {
  readonly yaw: number;
  readonly pitch: number;
}

/**
 * The browser's game glue around a GameSession, the web twin of the terminal's
 * GameRuntime: builds the session for a story or free-roam start, runs it at
 * the fixed 64 Hz tick with interpolation, and reports area changes, view
 * resyncs, Pip lines and toasts. No DOM, no renderer: it runs in Node.
 */
export class PlaySession {
  readonly session: GameSession;
  readonly mode: PlayMode;
  readonly loop = new FixedStepLoop();
  alpha = 1;
  /** Seconds of real time while playing. */
  clock = 0;
  /** Set when the story reaches an ending in this run; the page rolls credits once the epilogue closes. */
  endingReached = false;
  private seenSim: GameSim | null = null;
  private viewDirty = true;
  private lastPip = -Infinity;
  private idleSeconds = 0;
  private readonly unsubscribe: () => void;
  /** Clock time of the last locked-gate hint, per target area. */
  private readonly lockedHints = new Map<AreaId, number>();

  constructor(private readonly options: PlaySessionOptions) {
    this.mode = options.mode;
    const story = options.mode.kind === 'story';
    this.session = new GameSession({
      levels: options.levels,
      bus: options.bus,
      save: this.initialSave(),
      ghostStore: story ? options.ghosts : new MemoryGhostStore(),
      ...(story ? { sink: options.sink } : {}),
      ...(options.dashGhosts ? { dashGhosts: options.dashGhosts } : {}),
    });
    this.unsubscribe = options.bus.onAny((event) => this.onEvent(event));
    this.enter();
  }

  get sim(): GameSim | null {
    return this.session.sim;
  }

  get isStory(): boolean {
    return this.mode.kind === 'story';
  }

  /**
   * Advance real time. `playing` false freezes the world (pause, photo mode)
   * and draws the last tick as is.
   */
  frame(frameSeconds: number, playing: boolean, sample: () => InputFrame): number {
    const seconds = Math.min(C.maxFrameSeconds, Math.max(0, frameSeconds));
    if (!this.session.sim || !playing) {
      this.alpha = 1;
      return this.alpha;
    }
    this.clock += seconds;
    let moving = false;
    this.alpha = this.loop.advance(seconds, () => {
      const input = sample();
      moving ||= input.forward || input.back || input.left || input.right;
      this.session.step(input);
    });
    this.watchPip(seconds, moving);
    return this.alpha;
  }

  /** The sim when it changed since the last call (first spawn, area switch), else null. */
  takeNewSim(): GameSim | null {
    const sim = this.session.sim;
    if (sim === this.seenSim) return null;
    this.seenSim = sim;
    this.viewDirty = true;
    return sim;
  }

  /** The player's look angles when the view must be resynced, else null. */
  takeViewSync(): ViewSync | null {
    const sim = this.session.sim;
    if (!this.viewDirty || !sim) return null;
    this.viewDirty = false;
    return { yaw: sim.player.yaw, pitch: sim.player.pitch };
  }

  /** Respawn at the last checkpoint (R). */
  respawn(): void {
    if (this.session.dialogue()) return;
    this.session.sim?.respawn();
    this.viewDirty = true;
  }

  setPaused(paused: boolean): void {
    if (paused !== this.session.paused) this.session.setPaused(paused);
  }

  /** What interact would hit now, hidden while a dialogue is open. */
  interactable(): Interactable | null {
    return this.session.dialogue() ? null : this.session.nearbyInteractable();
  }

  /** HUD prompt for the interactable, with the interact key's label. */
  prompt(keyLabel: string): string | null {
    const target = this.interactable();
    if (!target) return null;
    return fill(target.kind === 'npc' ? T.promptTalk : T.promptUse, keyLabel);
  }

  /** The first active task's title. */
  objective(): string | null {
    const active = this.session.story.activeObjectives()[0];
    if (!active) return null;
    return getStoryData().quests.find((q) => q.id === active.questId)?.title ?? null;
  }

  /** Credits are due: an ending was reached in this run and its epilogue has closed. */
  creditsDue(): boolean {
    return this.endingReached && this.session.dialogue() === null;
  }

  /** Pip says something about a situation. */
  pip(situation: PipSituation): void {
    this.options.notify.pip(this.session.story.pipLine(situation));
  }

  /** A copy of the live save to write now (pause, quit), or null in free roam. */
  saveSnapshot(): SaveData | null {
    return this.isStory && this.session.sim ? structuredClone(this.session.save) : null;
  }

  dispose(): void {
    this.unsubscribe();
    this.session.dispose();
  }

  private initialSave(): SaveData {
    const mode = this.mode;
    const stored = this.options.storedSave();
    if (mode.kind === 'free-roam') return freeRoamSave(stored);
    if (mode.start === 'continue') return structuredClone(stored);
    const fresh = createEmptySave();
    fresh.bootSeen = stored.bootSeen;
    return fresh;
  }

  private enter(): void {
    const mode = this.mode;
    if (mode.kind === 'free-roam') this.session.enterArea(mode.area);
    else if (mode.start === 'continue') {
      if (!this.session.resume()) this.session.enterArea(HUB_AREA_ID);
    } else this.session.enterArea(HUB_AREA_ID);
  }

  private watchPip(seconds: number, moving: boolean): void {
    const snap = this.session.sim?.snapshot();
    if (!snap) return;
    this.idleSeconds = moving || snap.player.speed > 1 ? 0 : this.idleSeconds + seconds;
    if (this.clock - this.lastPip < C.pip.cooldownSeconds) return;
    if (snap.player.speed > C.pip.highSpeed) this.pipOnce('high-speed');
    else if (this.idleSeconds > C.pip.idleSeconds) this.pipOnce('idle');
  }

  private pipOnce(situation: PipSituation): void {
    this.lastPip = this.clock;
    this.idleSeconds = 0;
    this.pip(situation);
  }

  /** Pip explains a locked gate, at most once per cooldown for the same gate. Same rule as the terminal. */
  private lockedExit(area: AreaId): void {
    const last = this.lockedHints.get(area);
    if (last !== undefined && this.clock - last < C.lockedHintCooldownSeconds) return;
    this.lockedHints.set(area, this.clock);
    this.options.notify.pip(lockedExitHint(area));
  }

  private onEvent(event: GameEvent): void {
    const notify = this.options.notify;
    switch (event.type) {
      case 'player/respawned':
        this.viewDirty = true;
        if (this.clock - this.lastPip >= C.pip.cooldownSeconds) this.pipOnce('falling');
        break;
      case 'quest/started':
        notify.toast(fill(T.questStarted, questTitle(event.questId)), 'quest');
        break;
      case 'quest/completed':
        notify.toast(fill(T.questCompleted, questTitle(event.questId)), 'quest');
        break;
      case 'route/finished':
        if (event.beatGhost !== null) notify.toast(event.beatGhost ? T.beatGhost : T.lostGhost, 'dash');
        break;
      case 'area/exited':
        if (!this.session.isUnlocked(event.target)) this.lockedExit(event.target);
        break;
      case 'ending/reached':
        this.endingReached = true;
        break;
      default:
        break;
    }
  }
}

function questTitle(questId: string): string {
  return getStoryData().quests.find((q) => q.id === questId)?.title ?? questId;
}
