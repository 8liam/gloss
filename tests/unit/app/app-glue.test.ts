import { describe, expect, it, vi } from 'vitest';
import { parseAppQuery } from '../../../src/lib/app/app-query';
import { PersistentGhostStore, type GhostBackend } from '../../../src/lib/app/ghost-db';
import { keyLabel } from '../../../src/lib/app/key-label';
import { districtAreas, registryLevelSource } from '../../../src/lib/app/level-source';
import { PlaySession, type PlaySessionOptions } from '../../../src/lib/app/play-session';
import { reportUnknownSound, SoundEmitters } from '../../../src/lib/app/sound-emitters';
import { AREA_IDS, createEmptySave, EMPTY_INPUT_FRAME, EventBus, HUB_AREA_ID, type InputFrame, type SaveData } from '../../../src/lib/contracts';
import { DISTRICT_ORDER, freeRoamSave, MemoryGhostStore, type GhostStore } from '../../../src/lib/game';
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

describe('freeRoamSave', () => {
  it('opens every area on a copy and leaves the stored save as it was', () => {
    const stored = createEmptySave();
    stored.bootSeen = true;
    stored.areas['aquarium-plaza'] = { unlocked: false, restoredPercent: 40, bestTimes: {}, bestDeliveries: {} };
    const save = freeRoamSave(stored);
    expect(save.bootSeen).toBe(true);
    expect(save.areas['aquarium-plaza']?.restoredPercent).toBe(40);
    for (const area of AREA_IDS) expect(save.areas[area]?.unlocked).toBe(true);
    expect(stored.areas['aquarium-plaza']?.unlocked).toBe(false);
    expect(stored.areas['the-cloud']).toBeUndefined();
  });
});

describe('level source', () => {
  it('serves all six areas', () => {
    expect(districtAreas()).toEqual([...DISTRICT_ORDER]);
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

  it('stops waiting for a backend that never answers', async () => {
    const warnings: string[] = [];
    const stuck: GhostBackend = { loadAll: () => new Promise<readonly string[]>(() => undefined), put: () => Promise.resolve() };
    const store = new PersistentGhostStore(stuck, (m) => warnings.push(m));
    expect(await store.hydrate(5)).toBe(0);
    expect(warnings).toHaveLength(1);
  });

  it('a late hydrate never replaces a ghost put during play', async () => {
    let answer: (rows: readonly string[]) => void = () => undefined;
    const late: GhostBackend = { loadAll: () => new Promise<readonly string[]>((resolve) => (answer = resolve)), put: () => Promise.resolve() };
    const store = new PersistentGhostStore(late, () => undefined);
    expect(await store.hydrate(5)).toBe(0);
    const fresh: Ghost = { ...GHOST, seconds: 1 };
    store.put(fresh);
    answer([serializeGhost(GHOST)]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(store.get(GHOST.routeId)).toBe(fresh);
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

describe('reportUnknownSound', () => {
  it('logs each unknown id once, and only in dev', () => {
    const logs: string[] = [];
    reportUnknownSound('no-such-sound-a', (m) => logs.push(m), true);
    reportUnknownSound('no-such-sound-a', (m) => logs.push(m), true);
    reportUnknownSound('no-such-sound-b', (m) => logs.push(m), false);
    expect(logs).toHaveLength(1);
  });
});

describe('PlaySession', () => {
  const forward: InputFrame = { ...EMPTY_INPUT_FRAME, forward: true };

  const make = (mode: PlaySessionOptions['mode'], stored: SaveData = createEmptySave(), ghosts: GhostStore = new MemoryGhostStore()) => {
    const saves: SaveData[] = [];
    const toasts: string[] = [];
    const pips: string[] = [];
    const play = new PlaySession({
      levels: registryLevelSource,
      bus: new EventBus(),
      mode,
      storedSave: () => stored,
      sink: { save: (data) => saves.push(data) },
      ghosts,
      notify: { pip: (text) => pips.push(text), toast: (text) => toasts.push(text) },
      dashGhosts: () => null,
    });
    return { play, saves, toasts, pips };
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

  it('free roam keeps new ghosts away from the persisted store; story writes them', () => {
    for (const mode of [{ kind: 'free-roam', area: HUB_AREA_ID }, { kind: 'story', start: 'new' }] as const) {
      const persisted = new MemoryGhostStore();
      const { play } = make(mode, createEmptySave(), persisted);
      const sim = play.sim;
      if (!sim) throw new Error('no sim');
      vi.spyOn(sim, 'lastGhost', 'get').mockReturnValue(GHOST);
      play.session.bus.emit({ type: 'route/finished', routeId: GHOST.routeId, seconds: GHOST.seconds, beatGhost: null });
      expect(persisted.get(GHOST.routeId)).toBe(mode.kind === 'story' ? GHOST : null);
      play.dispose();
    }
  });

  it('Continue after free roam loads the real save', () => {
    const stored = createEmptySave();
    stored.playtimeSeconds = 12;
    stored.currentArea = 'aquarium-plaza';
    stored.areas['aquarium-plaza'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    const before = structuredClone(stored);
    const roam = make({ kind: 'free-roam', area: 'the-cloud' }, stored);
    for (let i = 0; i < 10; i++) roam.play.frame(1 / 30, true, () => forward);
    roam.play.dispose();
    expect(stored).toEqual(before);
    const { play } = make({ kind: 'story', start: 'continue' }, stored);
    expect(play.session.area).toBe('aquarium-plaza');
    expect(play.session.isUnlocked('the-cloud')).toBe(false);
    expect(play.saveSnapshot()?.playtimeSeconds).toBe(12);
    play.dispose();
  });

  it('Pip explains a locked gate once per cooldown', () => {
    const { play, pips } = make({ kind: 'story', start: 'new' });
    play.session.bus.emit({ type: 'area/exited', area: HUB_AREA_ID, target: 'the-cloud' });
    play.session.bus.emit({ type: 'area/exited', area: HUB_AREA_ID, target: 'the-cloud' });
    expect(pips).toHaveLength(1);
    expect(pips[0]).toContain('The Cloud');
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
