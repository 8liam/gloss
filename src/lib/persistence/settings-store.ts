import {
  AccessibilitySettingsSchema,
  AudioSettingsSchema,
  GraphicsSettingsSchema,
  InputSettingsSchema,
  SETTINGS_STORAGE_KEY,
  createDefaultSettings,
  parseSettings,
  type EventBus,
  type GameSettings,
} from '../contracts';
import type { KeyValueStorage, SettingsSection, SettingsStore } from './persistence.types';
import { createEmitter, getDefaultStorage, readJson, writeJson } from './storage';

const SECTION_SCHEMAS = {
  graphics: GraphicsSettingsSchema,
  input: InputSettingsSchema,
  audio: AudioSettingsSchema,
  accessibility: AccessibilitySettingsSchema,
} as const satisfies Record<SettingsSection, unknown>;

export interface SettingsStoreOptions {
  storage?: KeyValueStorage;
  /** When given, every change emits `settings/changed`. */
  bus?: EventBus;
}

/** Settings backed by storage. Corrupt or partial data recovers through parseSettings. */
export function createSettingsStore(options: SettingsStoreOptions = {}): SettingsStore {
  const storage = options.storage ?? getDefaultStorage();
  const emitter = createEmitter<GameSettings>();
  let current = parseSettings(readJson(storage, SETTINGS_STORAGE_KEY));

  const commit = (next: GameSettings): void => {
    current = next;
    writeJson(storage, SETTINGS_STORAGE_KEY, next);
    emitter.emit(next);
    options.bus?.emit({ type: 'settings/changed' });
  };

  return {
    get: () => current,
    subscribe: (listener) => emitter.add(listener),
    update(section, patch) {
      const merged: unknown = { ...current[section], ...patch };
      const result = SECTION_SCHEMAS[section].safeParse(merged);
      if (!result.success) return false;
      commit(parseSettings({ ...current, [section]: result.data }));
      return true;
    },
    reset(section) {
      const defaults = createDefaultSettings();
      commit(section ? parseSettings({ ...current, [section]: defaults[section] }) : defaults);
    },
  };
}
