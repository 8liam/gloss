import { createSaveStore, createSettingsStore, type KeyValueStorage, type SaveStore, type SettingsStore } from '../../persistence';
import type { GhostStore } from '../../game';
import { createGhostFileStore } from './ghost-file-store';
import { TERMINAL_PREFS_KEY } from './persistence.config';
import { parseTerminalPrefs, type TerminalPrefs } from './terminal-prefs.schema';

/** Terminal-only preferences with validated writes. */
export interface TerminalPrefsStore {
  get(): TerminalPrefs;
  update(patch: Partial<TerminalPrefs>): void;
}

export function createTerminalPrefsStore(storage: KeyValueStorage): TerminalPrefsStore {
  const read = (): unknown => {
    try {
      const text = storage.getItem(TERMINAL_PREFS_KEY);
      return text === null ? undefined : (JSON.parse(text) as unknown);
    } catch {
      return undefined;
    }
  };
  let current = parseTerminalPrefs(read());
  return {
    get: () => current,
    update(patch) {
      current = parseTerminalPrefs({ ...current, ...patch });
      try {
        storage.setItem(TERMINAL_PREFS_KEY, JSON.stringify(current));
      } catch {
        // Keep the in-memory value; the next write retries.
      }
    },
  };
}

/** Every store the terminal front end persists, over one storage. */
export interface TerminalStores {
  readonly save: SaveStore;
  readonly settings: SettingsStore;
  readonly prefs: TerminalPrefsStore;
  readonly ghosts: GhostStore;
}

export function createTerminalStores(storage: KeyValueStorage): TerminalStores {
  return {
    save: createSaveStore({ storage }),
    settings: createSettingsStore({ storage }),
    prefs: createTerminalPrefsStore(storage),
    ghosts: createGhostFileStore(storage),
  };
}
