import { createEmptySave, HUB_AREA_ID, type CharacterId, type GameEvent, type SaveData, type SimSnapshot } from '../../contracts';
import { GameSession, type DashGhostSource, type LevelSource } from '../../game';
import { FixedStepLoop, type GameSim } from '../../sim';
import { getStoryData, type PipSituation } from '../../story';
import { formatTimer } from '../../../components/shared/ui-format';
import { TerminalInputMapper, type HeldReader, type LookOptions } from '../input/input-mapper';
import type { TerminalStores } from '../persistence/stores';
import { RUNTIME_CONFIG as R, TOAST_TEXT as T } from './runtime.config';
import type { DialogueView, Toast } from './runtime.types';

const fill = (template: string, value: string): string => template.replace('{x}', value);

export interface GameRuntimeOptions {
  readonly levels: LevelSource;
  readonly stores: TerminalStores;
  /** Dash's ghosts. Tests pass `() => null` to skip autopilot generation. */
  readonly dashGhosts?: DashGhostSource;
  /** Rings the terminal bell when the setting is on. */
  readonly bell?: () => void;
}

/**
 * The terminal's game glue around a GameSession: builds sessions from the
 * stored save, drives them at the fixed 64 Hz tick with interpolation,
 * turns events into toasts and a dialogue view, and saves through the
 * stores. No drawing: the tui front end reads it.
 */
export class GameRuntime {
  session: GameSession;
  readonly input = new TerminalInputMapper();
  readonly loop = new FixedStepLoop();
  /** Interpolation factor for the last frame. */
  alpha = 0;
  toasts: Toast[] = [];
  /** Seconds of play, for toasts and effects. */
  clock = 0;
  /** Set when the story reaches an ending; the front end shows credits. */
  endingReached = false;
  private lastSim: GameSim | null = null;
  private dialogueId: string | null = null;
  private lineIndex = 0;
  private resyncView = false;
  private lastPip = -Infinity;
  private idleSeconds = 0;
  private unsubscribe: () => void = () => undefined;

  constructor(private readonly options: GameRuntimeOptions) {
    this.session = this.createSession(options.stores.save.get());
  }

  /** Whether the stored save has anything to continue. */
  get canContinue(): boolean {
    const save = this.options.stores.save.get();
    return save.playtimeSeconds > 0;
  }

  get sim(): GameSim | null {
    return this.session.sim;
  }

  /** Start over from an empty save. The boot flag carries over. */
  newGame(): void {
    const bootSeen = this.options.stores.save.get().bootSeen;
    const save = createEmptySave();
    save.bootSeen = bootSeen;
    this.options.stores.save.update(() => save);
    this.replaceSession(save);
    this.session.enterArea(HUB_AREA_ID);
    this.afterEnter();
  }

  /** Continue the stored save at its last checkpoint. */
  continueGame(): boolean {
    this.replaceSession(structuredClone(this.options.stores.save.get()));
    const ok = this.session.resume() || this.session.enterArea(HUB_AREA_ID);
    this.afterEnter();
    return ok;
  }

  /** Write the live save now: on pause, quit to title and exit, so playtime since the last autosave is kept. */
  persist(): void {
    if (!this.session.sim) return;
    const save = structuredClone(this.session.save);
    this.options.stores.save.update(() => save);
  }

  markBootSeen(): void {
    this.session.markBootSeen();
  }

  /** Leave play: pause the session. */
  setPaused(paused: boolean): void {
    this.session.setPaused(paused);
  }

  /** Advance real time: turn the view, then run whole ticks. `playing` false only ages toasts. */
  frame(held: HeldReader, frameSeconds: number, look: LookOptions, playing: boolean): void {
    const seconds = Math.min(R.maxFrameSeconds, Math.max(0, frameSeconds));
    this.clock += seconds;
    this.toasts = this.toasts.filter((toast) => toast.until > this.clock);
    if (!this.session.sim || !playing) {
      // Nothing steps, so draw the last tick as is instead of a stale blend.
      this.alpha = 1;
      return;
    }
    const talking = this.session.dialogue() !== null;
    // Up/Down and I/K pick a dialogue choice: they must not also pitch the view.
    if (!talking) this.input.look(held, seconds, look);
    const enabled = !talking;
    this.alpha = this.loop.advance(seconds, () => {
      this.session.step(this.input.frame(held, enabled));
      this.afterStep();
    });
    this.watchPip(seconds, enabled && this.input.frame(held, true).forward);
  }

  /** Respawn at the last checkpoint (R). */
  respawn(): void {
    this.session.sim?.respawn();
    this.resyncView = true;
    this.afterStep();
  }

  snapshot(): SimSnapshot | null {
    return this.session.sim?.snapshot() ?? null;
  }

  /** The open dialogue as the box shows it, or null. */
  dialogue(): DialogueView | null {
    const dialogue = this.session.dialogue();
    if (!dialogue) {
      this.dialogueId = null;
      return null;
    }
    if (dialogue.id !== this.dialogueId) {
      this.dialogueId = dialogue.id;
      this.lineIndex = 0;
    }
    const index = Math.min(this.lineIndex, dialogue.lines.length - 1);
    const line = dialogue.lines[index];
    const last = this.lineIndex >= dialogue.lines.length - 1;
    return {
      id: dialogue.id,
      speaker: line?.speaker ?? 'pip',
      text: line?.text ?? '',
      index,
      count: dialogue.lines.length,
      choice: last && dialogue.choice ? dialogue.choice : null,
    };
  }

  /** Next line, or close a dialogue that has no choice. */
  advanceDialogue(): void {
    const dialogue = this.session.dialogue();
    if (!dialogue) return;
    if (this.lineIndex < dialogue.lines.length - 1) {
      this.lineIndex++;
      return;
    }
    if (!dialogue.choice) this.session.closeDialogue();
  }

  choose(option: string): boolean {
    const choice = this.session.dialogue()?.choice;
    return choice ? this.session.choose(choice.choiceId, option) : false;
  }

  /** Pip says something about a situation, as a toast. */
  pip(situation: PipSituation): void {
    this.toast('pip', this.session.story.pipLine(situation));
  }

  /** The first active task's title, for the HUD. */
  objective(): string | null {
    const active = this.session.story.activeObjectives()[0];
    if (!active) return null;
    return getStoryData().quests.find((q) => q.id === active.questId)?.title ?? null;
  }

  dispose(): void {
    this.unsubscribe();
    this.session.dispose();
  }

  private createSession(save: SaveData): GameSession {
    const stores = this.options.stores;
    const session = new GameSession({
      levels: this.options.levels,
      save,
      sink: { save: (data) => void stores.save.update(() => data) },
      ghostStore: stores.ghosts,
      ...(this.options.dashGhosts ? { dashGhosts: this.options.dashGhosts } : {}),
    });
    this.unsubscribe = session.bus.onAny((event) => this.onEvent(event));
    return session;
  }

  private replaceSession(save: SaveData): void {
    this.dispose();
    this.session = this.createSession(save);
    this.lastSim = null;
    this.dialogueId = null;
    this.toasts = [];
    this.endingReached = false;
    this.loop.reset();
  }

  private afterEnter(): void {
    this.resyncView = true;
    this.afterStep();
  }

  /** Keep the view in step with the sim after a spawn, respawn or area change. */
  private afterStep(): void {
    const sim = this.session.sim;
    if (sim !== this.lastSim) {
      this.lastSim = sim;
      this.resyncView = true;
    }
    if (this.resyncView && sim) {
      this.input.sync(sim.player.yaw, sim.player.pitch);
      this.resyncView = false;
    }
  }

  private watchPip(seconds: number, moving: boolean): void {
    const snap = this.session.sim?.snapshot();
    if (!snap) return;
    this.idleSeconds = moving || snap.player.speed > 1 ? 0 : this.idleSeconds + seconds;
    if (this.clock - this.lastPip < R.pip.cooldownSeconds) return;
    if (snap.player.speed > R.pip.highSpeed) this.pipOnce('high-speed');
    else if (this.idleSeconds > R.pip.idleSeconds) this.pipOnce('idle');
  }

  private pipOnce(situation: PipSituation): void {
    this.lastPip = this.clock;
    this.idleSeconds = 0;
    this.pip(situation);
  }

  private toast(speaker: CharacterId | 'system', text: string): void {
    this.toasts.push({ speaker, text, until: this.clock + R.toastSeconds });
    if (this.toasts.length > R.maxToasts) this.toasts.shift();
  }

  private ring(): void {
    this.options.bell?.();
  }

  private onEvent(event: GameEvent): void {
    switch (event.type) {
      case 'dialogue/line': {
        const open = this.session.dialogue();
        if (!open || !open.lines.some((line) => line.text === event.text)) this.toast(event.speaker, event.text);
        break;
      }
      case 'player/respawned':
        this.resyncView = true;
        if (this.clock - this.lastPip >= R.pip.cooldownSeconds) this.pipOnce('falling');
        break;
      case 'checkpoint/reached':
        this.toast('system', T.checkpoint);
        this.ring();
        break;
      case 'quest/started':
        this.toast('system', fill(T.questStarted, this.questTitle(event.questId)));
        break;
      case 'quest/completed':
        this.toast('system', fill(T.questCompleted, this.questTitle(event.questId)));
        this.ring();
        break;
      case 'route/finished':
        this.toast('system', fill(T.routeFinished, formatTimer(event.seconds)));
        if (event.beatGhost !== null) this.toast('dash', event.beatGhost ? T.beatGhost : T.lostGhost);
        this.ring();
        break;
      case 'orb/picked-up':
        this.toast('system', T.orbPicked);
        break;
      case 'orb/delivered':
        this.toast('system', fill(T.orbDelivered, formatTimer(event.seconds)));
        this.ring();
        break;
      case 'collectible/found':
        this.toast('system', fill(T.collectible, event.kind));
        this.ring();
        break;
      case 'area/restored':
        this.toast('system', fill(T.restored, `${Math.round(event.percent)}%`));
        break;
      case 'ending/reached':
        this.endingReached = true;
        this.ring();
        break;
      default:
        break;
    }
  }

  private questTitle(questId: string): string {
    return getStoryData().quests.find((q) => q.id === questId)?.title ?? questId;
  }
}
