import { SAVE_STORAGE_KEY, createEmptySave, parseSave, type SaveData } from '../contracts';
import type { KeyValueStorage, SaveStore } from './persistence.types';
import { createEmitter, getDefaultStorage, readJson, writeJson } from './storage';

export interface SaveStoreOptions {
  storage?: KeyValueStorage;
}

/** Save progress backed by storage. Nothing salvageable starts a fresh save. */
export function createSaveStore(options: SaveStoreOptions = {}): SaveStore {
  const storage = options.storage ?? getDefaultStorage();
  const emitter = createEmitter<SaveData>();
  let current = parseSave(readJson(storage, SAVE_STORAGE_KEY)) ?? createEmptySave();

  const commit = (next: SaveData): void => {
    current = next;
    writeJson(storage, SAVE_STORAGE_KEY, next);
    emitter.emit(next);
  };

  return {
    get: () => current,
    subscribe: (listener) => emitter.add(listener),
    update(mutate) {
      const next = parseSave(mutate(structuredClone(current)));
      if (!next) return false;
      commit(next);
      return true;
    },
    reset: () => commit(createEmptySave()),
  };
}
