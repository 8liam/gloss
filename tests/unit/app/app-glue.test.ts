import { describe, expect, it } from 'vitest';
import { parseAppQuery } from '../../../src/lib/app/app-query';
import { createFreeRoamSave } from '../../../src/lib/app/free-roam';
import { PersistentGhostStore, type GhostBackend } from '../../../src/lib/app/ghost-db';
import { keyLabel } from '../../../src/lib/app/key-label';
import { districtAreas, registryLevelSource } from '../../../src/lib/app/level-source';
import { PlaySession, type PlaySessionOptions } from '../../../src/lib/app/play-session';
import { SoundEmitters } from '../../../src/lib/app/sound-emitters';
import { AREA_IDS, createEmptySave, EMPTY_INPUT_FRAME, EventBus, HUB_AREA_ID, type InputFrame, type SaveData } from '../../../src/lib/contracts';
import { MemoryGhostStore } from '../../../src/lib/game';
import { serializeGhost, type Ghost } from '../../../src/lib/sim';
import { getLevel } from '../../../src/levels/registry';

const GHOST: Ghost = { routeId: 'lk-fast-line', tickRate: 64, seconds: 1.5, frames: new Float32Array([0, 0, 0, 0, 1, 2, 3, 4]) };

describe('parseAppQuery', () => {
  it('reads area, webgl, preset and fastboot', () => {
    expect(parseAppQuery('?area=the-cloud&webgl&preset=potato&fastboot')).toEqual({ area: 'the-cloud', forceWebGL: true, preset: 'potato', fastBoot: true });
  });

  it('ignores unknown areas and presets', () => {
    expect(parseAppQuery('?area=atlantis&preset=ultra')).toEqual({ area: null, forceWebGL: false, preset: null, fastBoot: false });
  });
});

describe('createFreeRoamSave', () => {
  it('opens every area and starts in the picked one', () => {
    const save = createFreeRoamSave('media-district');
    expect(save.currentArea).toBe('media-district');
    expect(save.bootSeen).toBe(true);
    for (const area of AREA_IDS) expect(save.areas[area]?.unlocked).toBe(true);
  });
});

describe('level source', () => {
  it('serves all six areas', () => {
    expect(districtAreas()).toEqual([...AREA_IDS]);
    for (const area of AREA_IDS) expect(registryLevelSource.get(area).id).toBe(area);
  });
});

describe('keyLabel', () => {
  it('shortens key codes', () => {
    expect(keyLabel('KeyE')).toBe('E');
    expect(keyLabel('Digit3')).toBe('3');
    expect(keyLabel('Space')).toBe('Space');
  });
});

describe('PersistentGhostStore', () => {
  const memoryBackend = (initial: string[] = []): GhostBackend & { readonly rows: Map<string, string> } => {
    const rows = new Map(initial.map((text, i) => [String(i), text]));
    return {
      rows,
      loadAll: () => Promise.resolve([...rows.values()]),
      put: (routeId, text) => {
        rows.set(routeId, text);
        return Promise.resolve();
      },
    };
  };

  it('hydrates stored ghosts and skips corrupt ones with a warning', async () => {
    const warnings: string[] = [];
    const store = new PersistentGhostStore(memoryBackend([serializeGhost(GHOST), 'garbage']), (m) => warnings.push(m));
    expect(await store.hydrate()).toBe(1);
    expect(store.get(GHOST.routeId)?.seconds).toBe(GHOST.seconds);
    expect(warnings).toHaveLength(1);
  });

  it('writes through to the backend', async () => {
    const backend = memoryBackend();
    const store = new PersistentGhostStore(backend);
    store.put(GHOST);
    await Promise.resolve();
    expect(backend.rows.get(GHOST.routeId)).toBe(serializeGhost(GHOST));
    expect(store.get(GHOST.routeId)).toBe(GHOST);
  });

  it('works in memory without a backend', async () => {
    const store = new PersistentGhostStore(null);
    expect(await store.hydrate()).toBe(0);
    store.put(GHOST);
    expect(store.get(GHOST.routeId)).toBe(GHOST);
  });
});

describe('SoundEmitters', () => {
  it('plays each level sound on entering its radius, then waits out the cooldown', () => {
    const level = getLevel(HUB_AREA_ID);
    const sound = level.entities.find((e) => e.type === 'sound');
    if (sound?.type !== 'sound') throw new Error('lagoon-key has no sound entity');
    const emitters = new SoundEmitters(level, 10);
    const far: [number, number, number] = [sound.position[0] + sound.radius * 50, sound.position[1], sound.position[2]];
    expect(emitters.update(far, 0)).toEqual([]);
    const hits = emitters.update(sound.position, 1);
    expect(hits.some((h) => h.position === sound.position)).toBe(true);
    expect(emitters.update(sound.position, 2)).toEqual([]);
    emitters.update(far, 3);
    expect(emitters.update(sound.position, 4).some((h) => h.position === sound.position)).toBe(false);
    emitters.update(far, 20);
    expect(emitters.update(sound.position, 21).some((h) => h.position === sound.position)).toBe(true);
  });
});

describe('PlaySession', () => {
  const forward: InputFrame = { ...EMPTY_INPUT_FRAME, forward: true };

  const make = (mode: PlaySessionOptions['mode'], stored: SaveData = createEmptySave()) => {
    const saves: SaveData[] = [];
    const toasts: string[] = [];
    const play = new PlaySession({
      levels: registryLevelSource,
      bus: new EventBus(),
      mode,
      storedSave: () => stored,
      sink: { save: (data) => saves.push(data) },
      ghosts: new MemoryGhostStore(),
      notify: { pip: () => undefined, toast: (text) => toasts.push(text) },
      dashGhosts: () => null,
    });
    return { play, saves, toasts };
  };

  it('starts a new story game in the hub and autosaves it, keeping the boot flag', () => {
    const stored = createEmptySave();
    stored.bootSeen = true;
    stored.playtimeSeconds = 99;
    const { play, saves } = make({ kind: 'story', start: 'new' }, stored);
    expect(play.session.area).toBe(HUB_AREA_ID);
    expect(saves.at(-1)?.playtimeSeconds).toBe(0);
    expect(saves.at(-1)?.bootSeen).toBe(true);
    expect(play.takeNewSim()?.level.id).toBe(HUB_AREA_ID);
    expect(play.takeNewSim()).toBeNull();
    expect(play.takeViewSync()).not.toBeNull();
    expect(play.takeViewSync()).toBeNull();
    play.dispose();
  });

  it('continues the stored save in its area', () => {
    const stored = createEmptySave();
    stored.playtimeSeconds = 12;
    stored.currentArea = 'aquarium-plaza';
    stored.areas['aquarium-plaza'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    const { play } = make({ kind: 'story', start: 'continue' }, stored);
    expect(play.session.area).toBe('aquarium-plaza');
    expect(play.saveSnapshot()?.playtimeSeconds).toBe(12);
    play.dispose();
  });

  it('free roam never writes the story save', () => {
    const { play, saves } = make({ kind: 'free-roam', area: 'the-cloud' });
    expect(play.session.area).toBe('the-cloud');
    play.frame(0.1, true, () => forward);
    expect(saves).toEqual([]);
    expect(play.saveSnapshot()).toBeNull();
    play.dispose();
  });

  it('moves the player at the fixed tick and freezes while not playing', () => {
    const { play } = make({ kind: 'free-roam', area: HUB_AREA_ID });
    const start = play.sim?.snapshot().player.position ?? [0, 0, 0];
    for (let i = 0; i < 30; i++) play.frame(1 / 30, true, () => forward);
    const moved = play.sim?.snapshot().player.position ?? start;
    expect(Math.hypot(moved[0] - start[0], moved[2] - start[2])).toBeGreaterThan(16);
    const frozen = play.sim?.snapshot().player.position;
    expect(play.frame(0.1, false, () => forward)).toBe(1);
    expect(play.sim?.snapshot().player.position).toEqual(frozen);
    play.dispose();
  });

  it('pauses through the session once, and rolls credits after the epilogue', () => {
    const { play } = make({ kind: 'free-roam', area: HUB_AREA_ID });
    const paused: boolean[] = [];
    play.session.bus.on('game/paused', (e) => paused.push(e.paused));
    play.setPaused(true);
    play.setPaused(true);
    play.setPaused(false);
    expect(paused).toEqual([true, false]);
    expect(play.creditsDue()).toBe(false);
    play.session.bus.emit({ type: 'ending/reached', ending: 'archive' });
    expect(play.endingReached).toBe(true);
    expect(play.creditsDue()).toBe(play.session.dialogue() === null);
    play.dispose();
  });

  it('turns quest events into toasts and prompts with the key label', () => {
    const { play, toasts } = make({ kind: 'story', start: 'new' });
    play.session.bus.emit({ type: 'quest/started', questId: 'no-such-quest' });
    expect(toasts).toEqual(['New task: no-such-quest']);
    const prompt = play.prompt('E');
    expect(prompt === null || prompt.startsWith('E  ')).toBe(true);
    play.dispose();
  });
});
