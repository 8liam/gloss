import type { AreaId, CharacterId, Dialogue, EventBus, SimSnapshot } from '../../lib/contracts';
import type { SaveStore, SettingsStore, UiPrefsStore } from '../../lib/persistence';
import type { BootStrings, BootTiming } from '../boot/boot.types';
import type { CreditsSection } from '../credits/credits.types';
import type { PhotoState } from '../photo-mode/photo-mode.types';
import type { ToastOptions } from '../toasts/toasts.types';
import type { UI_SCREENS, UI_SOUNDS } from './ui-root.config';

export type UiScreen = (typeof UI_SCREENS)[number];
export type UiSoundId = (typeof UI_SOUNDS)[number];
export type StartMode = 'continue' | 'new';

/** Side effects the UI asks the rest of the game for. The UI never plays audio or touches the engine itself. */
export interface UiHooks {
  /** The boot sequence's start-up chime slot. */
  onChime(): void;
  /** One call per dialogue line, for the speaker's voice blip. */
  onBlip(characterId: CharacterId, text: string): void;
  onUiSound(sound: UiSoundId): void;
  onStartGame(mode: StartMode): void;
  /** Title Districts: free roam in one area. The menu item shows only when `districts` is given. */
  onStartDistrict?(area: AreaId): void;
  onQuitToTitle(): void;
  onPhotoCapture(state: PhotoState): void;
  /** Live photo-mode values (flare 0..11, exposure), for the renderer. Optional. */
  onPhotoChange?(state: PhotoState): void;
}

/** The slice of the story runtime the dialogue box reads. `StoryRuntime` satisfies it. */
export interface UiStory {
  /** A dialogue's lines and optional choice, or null for an unknown id. */
  getDialogue(dialogueId: string): Dialogue | null;
  /** The dialogue whose lines were emitted last and has not ended, or null. */
  playingDialogue(): Dialogue | null;
}

export interface UiDeps {
  bus: EventBus;
  /** Latest sim snapshot, or null before the sim runs. Read once per frame while the HUD is up. */
  getSnapshot: () => SimSnapshot | null;
  settingsStore: SettingsStore;
  saveStore: SaveStore;
  /**
   * Story lookup for dialogue choices. Without it the box plays lines only and
   * emits no `dialogue/ended` or `choice/made`.
   */
  story?: UiStory;
  /** Title wallpaper choice. Defaults to a storage-backed store. */
  prefsStore?: UiPrefsStore;
  hooks: UiHooks;
  /** Boot copy and timing overrides (story data lands later). */
  boot?: { strings?: Partial<BootStrings>; timing?: Partial<BootTiming> };
  /** Credits roll overrides. */
  credits?: { gloss?: readonly CreditsSection[]; flat?: readonly CreditsSection[] };
  /**
   * Where dialogue answers go. Defaults to emitting `choice/made` and
   * `dialogue/ended` on the bus; a game passes its session so saves flush.
   */
  dialogueActions?: UiDialogueActions;
  /** Areas offered by the title's Districts window. Omit to hide it. */
  districts?: readonly AreaId[];
  /** Show credits on `ending/reached`. Defaults to true; a game turns it off to let the epilogue play first. */
  autoCredits?: boolean;
  /** First screen. Defaults to boot. */
  initialScreen?: UiScreen;
  /**
   * When true, the pause keybind on the HUD emits `game/paused`. Leave off
   * when the game's input layer already does this.
   */
  handlePauseKey?: boolean;
  /** Clock for the title gadget. */
  now?: () => Date;
}

export interface UiDialogueActions {
  choose(choiceId: string, option: string): void;
  close(dialogueId: string): void;
}

export interface UiHandle {
  show(screen: UiScreen): void;
  /** Interact prompt on the HUD. Null hides it. */
  setPrompt(text: string | null): void;
  /** Objective on the HUD. Null hides it. */
  setObjective(text: string | null): void;
  /** Skip the dialogue typewriter, or move to the next line. */
  advanceDialogue(): void;
  screen(): UiScreen;
  toast(text: string, options?: ToastOptions): void;
  pipSay(text: string): void;
  destroy(): void;
}
