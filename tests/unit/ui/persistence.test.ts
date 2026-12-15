import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_KEYBINDS,
  EventBus,
  SAVE_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  createDefaultSettings,
  createEmptySave,
} from '../../../src/lib/contracts';
import {
  UI_PREFS_STORAGE_KEY,
  createMemoryStorage,
  createSaveStore,
  createSettingsStore,
  createUiPrefsStore,
  getDefaultStorage,
  type KeyValueStorage,
} from '../../../src/lib/persistence';

const throwingStorage: KeyValueStorage = {
  getItem: () => {
    throw new Error('denied');
  },
  setItem: () => {
    throw new Error('quota');
  },
  removeItem: () => undefined,
};

describe('settings store', () => {
  it('recovers defaults from corrupt JSON', () => {
    const storage = createMemoryStorage({ [SETTINGS_STORAGE_KEY]: '{not json' });
    expect(createSettingsStore({ storage }).get()).toEqual(createDefaultSettings());
  });

  it('recovers defaults from a wrong format version', () => {
    const storage = createMemoryStorage({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ formatVersion: 99, audio: { master: 0.1 } }) });
    expect(createSettingsStore({ storage }).get().audio.master).toBe(createDefaultSettings().audio.master);
  });

  it('merges partial keybinds over the defaults', () => {
    const storage = createMemoryStorage({
      [SETTINGS_STORAGE_KEY]: JSON.stringify({ formatVersion: 1, input: { keybinds: { jump: 'KeyF' } } }),
    });
    const binds = createSettingsStore({ storage }).get().input.keybinds;
    expect(binds.jump).toBe('KeyF');
    expect(binds.forward).toBe(DEFAULT_KEYBINDS.forward);
    expect(binds['photo-mode']).toBe(DEFAULT_KEYBINDS['photo-mode']);
  });

  it('keeps valid sections when one section is corrupt', () => {
    const storage = createMemoryStorage({
      [SETTINGS_STORAGE_KEY]: JSON.stringify({ formatVersion: 1, graphics: { fov: 'wide' }, audio: { master: 0.25 } }),
    });
    const settings = createSettingsStore({ storage }).get();
    expect(settings.graphics.fov).toBe(createDefaultSettings().graphics.fov);
    expect(settings.audio.master).toBe(0.25);
  });

  it('persists updates, notifies subscribers and emits settings/changed', () => {
    const storage = createMemoryStorage();
    const bus = new EventBus();
    const onBus = vi.fn();
    bus.on('settings/changed', onBus);
    const store = createSettingsStore({ storage, bus });
    const listener = vi.fn();
    store.subscribe(listener);

    expect(store.update('audio', { music: 0.3 })).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(onBus).toHaveBeenCalledTimes(1);
    expect(createSettingsStore({ storage }).get().audio.music).toBe(0.3);
  });

  it('rejects an out-of-range patch instead of resetting the section', () => {
    const store = createSettingsStore({ storage: createMemoryStorage() });
    store.update('graphics', { fov: 110 });
    expect(store.update('graphics', { fov: 130 })).toBe(false);
    expect(store.update('graphics', { lensFlare: 11 })).toBe(false);
    expect(store.get().graphics.fov).toBe(110);
  });

  it('resets one section without touching the others', () => {
    const store = createSettingsStore({ storage: createMemoryStorage() });
    store.update('audio', { master: 0.1 });
    store.update('graphics', { fov: 100 });
    store.reset('audio');
    expect(store.get().audio.master).toBe(createDefaultSettings().audio.master);
    expect(store.get().graphics.fov).toBe(100);
  });

  it('works when storage throws', () => {
    const store = createSettingsStore({ storage: throwingStorage });
    expect(store.get()).toEqual(createDefaultSettings());
    expect(store.update('audio', { sfx: 0.5 })).toBe(true);
    expect(store.get().audio.sfx).toBe(0.5);
  });
});

describe('save store', () => {
  it('starts fresh from corrupt JSON', () => {
    const storage = createMemoryStorage({ [SAVE_STORAGE_KEY]: '][' });
    expect(createSaveStore({ storage }).get()).toEqual(createEmptySave());
  });

  it('starts fresh when nothing is salvageable', () => {
    const storage = createMemoryStorage({ [SAVE_STORAGE_KEY]: JSON.stringify({ formatVersion: 42 }) });
    expect(createSaveStore({ storage }).get()).toEqual(createEmptySave());
  });

  it('keeps good fields when one field is corrupt', () => {
    const storage = createMemoryStorage({ [SAVE_STORAGE_KEY]: JSON.stringify({ formatVersion: 1, bootSeen: true, chapter: -4 }) });
    const save = createSaveStore({ storage }).get();
    expect(save.bootSeen).toBe(true);
    expect(save.chapter).toBe(0);
  });

  it('persists updates and notifies', () => {
    const storage = createMemoryStorage();
    const store = createSaveStore({ storage });
    const listener = vi.fn();
    store.subscribe(listener);
    expect(store.update((s) => ({ ...s, bootSeen: true, wallpapers: ['lagoon-noon'] }))).toBe(true);
    expect(listener).toHaveBeenCalledOnce();
    const reloaded = createSaveStore({ storage }).get();
    expect(reloaded.bootSeen).toBe(true);
    expect(reloaded.wallpapers).toEqual(['lagoon-noon']);
  });

  it('does not let a mutation edit the stored object in place', () => {
    const store = createSaveStore({ storage: createMemoryStorage() });
    const before = store.get();
    store.update((s) => {
      s.fish.push('guppy');
      return s;
    });
    expect(before.fish).toEqual([]);
    expect(store.get().fish).toEqual(['guppy']);
  });
});

describe('ui prefs store', () => {
  it('falls back to the default wallpaper on bad data', () => {
    const storage = createMemoryStorage({ [UI_PREFS_STORAGE_KEY]: JSON.stringify({ wallpaper: 7 }) });
    expect(createUiPrefsStore({ storage }).get().wallpaper).toBe('aurora');
  });

  it('persists a wallpaper choice', () => {
    const storage = createMemoryStorage();
    createUiPrefsStore({ storage }).update({ wallpaper: 'media-dusk' });
    expect(createUiPrefsStore({ storage }).get().wallpaper).toBe('media-dusk');
  });
});

describe('default storage', () => {
  it('falls back to memory in Node', () => {
    const storage = getDefaultStorage();
    storage.setItem('k', 'v');
    expect(storage.getItem('k')).toBe('v');
  });
});
