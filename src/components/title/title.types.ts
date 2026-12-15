import type { SaveData } from '../../lib/contracts';
import type { UiPrefsStore } from '../../lib/persistence';

export interface TitleProps {
  save: SaveData;
  prefs: UiPrefsStore;
  onContinue: () => void;
  onNewGame: () => void;
  onSettings: () => void;
  onCredits: () => void;
  onUiSound: (sound: 'click' | 'open') => void;
  /** Clock source, injectable for tests and the lab. */
  now?: () => Date;
}

export interface TitleView {
  readonly root: HTMLElement;
  /** Re-focus the main menu, e.g. after a window on top closes. */
  focusMenu(): void;
  destroy(): void;
}

export type WallpaperRecipe =
  | { kind: 'aurora' }
  | { kind: 'css'; background: string };

export interface Wallpaper {
  id: string;
  label: string;
  recipe: WallpaperRecipe;
}

export interface WrongTime {
  hours24: number;
  minutes: number;
  /** "7:42 PM" */
  label: string;
}
