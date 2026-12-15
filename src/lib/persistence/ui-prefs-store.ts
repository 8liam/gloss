import { z } from 'zod';
import { DEFAULT_WALLPAPER_ID, UI_PREFS_STORAGE_KEY } from './persistence.config';
import type { KeyValueStorage, UiPrefs, UiPrefsStore } from './persistence.types';
import { createEmitter, getDefaultStorage, readJson, writeJson } from './storage';

const UiPrefsSchema = z.object({
  wallpaper: z.string().min(1).default(DEFAULT_WALLPAPER_ID).catch(DEFAULT_WALLPAPER_ID),
});

function parseUiPrefs(raw: unknown): UiPrefs {
  const result = UiPrefsSchema.safeParse(raw ?? {});
  return result.success ? result.data : UiPrefsSchema.parse({});
}

export function createUiPrefsStore(options: { storage?: KeyValueStorage } = {}): UiPrefsStore {
  const storage = options.storage ?? getDefaultStorage();
  const emitter = createEmitter<UiPrefs>();
  let current = parseUiPrefs(readJson(storage, UI_PREFS_STORAGE_KEY));
  return {
    get: () => current,
    subscribe: (listener) => emitter.add(listener),
    update(patch) {
      const result = UiPrefsSchema.safeParse({ ...current, ...patch });
      if (!result.success) return false;
      current = result.data;
      writeJson(storage, UI_PREFS_STORAGE_KEY, current);
      emitter.emit(current);
      return true;
    },
  };
}
