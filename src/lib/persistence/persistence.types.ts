import type { GameSettings, SaveData } from '../contracts';

/** The subset of the Web Storage API the stores use. Inject a fake in Node and tests. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type StoreListener<T> = (value: T) => void;

export interface ReadableStore<T> {
  get(): T;
  /** Calls the listener on every change. Returns an unsubscribe function. */
  subscribe(listener: StoreListener<T>): () => void;
}

export type SettingsSection = Exclude<keyof GameSettings, 'formatVersion'>;

export interface SettingsStore extends ReadableStore<GameSettings> {
  /**
   * Merge a patch into one section. The merged section is validated before it
   * is stored; an invalid patch is rejected (returns false) instead of letting
   * the schema's section fallback silently reset it.
   */
  update<S extends SettingsSection>(section: S, patch: Partial<GameSettings[S]>): boolean;
  /** Reset one section, or everything when no section is given. */
  reset(section?: SettingsSection): void;
}

export interface SaveStore extends ReadableStore<SaveData> {
  /** Apply a change. Rejected (returns false) when the result does not parse. */
  update(mutate: (save: SaveData) => SaveData): boolean;
  reset(): void;
}

export interface UiPrefs {
  /** Wallpaper id shown on the title desktop. */
  wallpaper: string;
}

export interface UiPrefsStore extends ReadableStore<UiPrefs> {
  update(patch: Partial<UiPrefs>): boolean;
}
