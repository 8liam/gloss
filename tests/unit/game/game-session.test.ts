import { describe, expect, it } from 'vitest';
import { createEmptySave, EventBus, type AreaId, type Level } from '../../../src/lib/contracts';
import { createDashGhostSource, DASH_GHOST, generateDashGhost, GameSession, MemoryGhostStore } from '../../../src/lib/game';
import { createAutopilot, GameSim, runAutopilot, type Ghost } from '../../../src/lib/sim';
import { loadFixtureCourse } from '../../fixtures/fixture-course';
import { createSession, fixtureLevels, frame, ofType, stepFor } from './helpers';

const ROUTE_ID = 'fixture-fast-line';
const PHYSICS_TIMEOUT_MS = 60_000;

/** Ada stands 80u in front of the spawn; a citizen with only ambient lines stands behind it. */
function withNpcs(level: Level): void {
  level.entities.push(
    { type: 'npc', id: 'npc-ada', position: [64, 0, -80], yaw: 0, characterId: 'ada', dialogueId: 'ada-wake-up' },
    { type: 'npc', id: 'npc-pier-regular', position: [64, 0, 60], yaw: 0, characterId: 'citizen', ambientId: 'lk-citizens' },
  );
}

function npcSession(save = createEmptySave()) {
  const t = createSession({ save, levels: fixtureLevels(withNpcs) });
  t.session.enterArea('lagoon-key');
  stepFor(t.session, 0.5);
  return t;
}

/** Drive the fixture fast line through the session until `done` or the route finishes. */
function driveFastLine(session: GameSession, done: () => boolean = () => false): void {
  const sim = session.sim;
  if (!sim) throw new Error('no sim');
  const pilot = createAutopilot(sim, ROUTE_ID);
  pilot.resync([sim.player.origin.x, sim.player.origin.y, sim.player.origin.z]);
  let finished = false;
  const off = session.bus.on('route/finished', () => (finished = true));
  for (let i = 0; i < 64 * 40 && !finished && !done(); i++)
    session.step(pilot.next({ snapshot: sim.snapshot(), surfNormal: sim.surfNormal(), ladderFacing: sim.ladderFacing(), ladderTop: sim.ladderTop() }));
  off();
}

describe('NPC interaction', () => {
  it('talks when the offered quest is not available, once per press', () => {
    const { session, events } = npcSession();
    expect(session.nearbyInteractable()).toMatchObject({ kind: 'npc', entityId: 'npc-ada', event: 'talk:ada-wake-up' });
    stepFor(session, 0.1, frame({ interact: true }));
    expect(ofType(events, 'interact')).toEqual([{ type: 'interact', entityId: 'npc-ada', event: 'talk:ada-wake-up' }]);
    expect(session.dialogue()?.id).toBe('ada-wake-up');
    expect(session.closeDialogue()).toBe(true);
    expect(ofType(events, 'quest/progress')).toContainEqual({ type: 'quest/progress', questId: 'main-first-sync', objectiveIndex: 0 });
  });

  it('offers the quest while it is available', () => {
    const save = createEmptySave();
    save.quests['main-first-sync'] = 'completed';
    const { session, events } = npcSession(save);
    expect(session.story.availableQuests().map((q) => q.id)).toContain('lk-orb-ferry');
    expect(session.nearbyInteractable()?.event).toBe('quest:lk-orb-ferry');
    session.step(frame({ interact: true }));
    expect(ofType(events, 'interact').map((e) => e.event)).toEqual(['quest:lk-orb-ferry']);
    expect(ofType(events, 'quest/started').map((e) => e.questId)).toContain('lk-orb-ferry');
  });

  it('does not re-open a dialogue closed while interact is still held', () => {
    const { session, events } = npcSession();
    session.step(frame({ interact: true }));
    expect(session.closeDialogue()).toBe(true);
    stepFor(session, 0.2, frame({ interact: true }));
    expect(ofType(events, 'interact')).toHaveLength(1);
    session.step(frame());
    session.step(frame({ interact: true }));
    expect(ofType(events, 'interact')).toHaveLength(2);
  });

  it('ignores ambient-only NPCs and NPCs out of range', () => {
    const { session, events } = createSession({ levels: fixtureLevels(withNpcs) });
    session.enterArea('lagoon-key');
    stepFor(session, 2, frame({ forward: true, yaw: -90 }));
    expect(session.nearbyInteractable()).toBeNull();
    session.step(frame({ interact: true }));
    expect(ofType(events, 'interact')).toEqual([]);
  });
});

describe('dialogue', () => {
  it('blocks movement while open and emits the final choice in contract order', () => {
    const { session, events, sink } = createSession();
    session.enterArea('lagoon-key');
    stepFor(session, 0.5);
    session.story.startDialogue('final-council');
    const before = session.sim?.player.origin.x ?? NaN;
    stepFor(session, 1, frame({ forward: true, yaw: -90 }));
    expect(session.sim?.player.origin.x).toBeCloseTo(before, 3);

    expect(session.closeDialogue()).toBe(false);
    expect(session.choose('final-choice', 'not-an-option')).toBe(false);
    expect(session.choose('other-choice', 'archive')).toBe(false);
    expect(session.choose('final-choice', 'archive')).toBe(true);

    const index = (type: string): number => events.findIndex((e) => e.type === type);
    expect(index('choice/made')).toBeGreaterThan(-1);
    expect(index('dialogue/ended')).toBeGreaterThan(index('choice/made'));
    expect(index('ending/reached')).toBeGreaterThan(index('dialogue/ended'));
    expect(ofType(events, 'dialogue/ended')[0]?.dialogueId).toBe('final-council');
    expect(session.state).toBe('ending');
    expect(session.ending).toBe('archive');
    expect(session.save.endingsSeen).toEqual(['archive']);
    expect(sink.reasons().at(-1)).toBe('ending');

    session.closeDialogue(); // epilogue
    stepFor(session, 0.5, frame({ forward: true, yaw: -90 }));
    expect(session.sim?.player.origin.x).toBeGreaterThan(before);
  });
});

describe('areas', () => {
  it('switches on area/exited only when the target is unlocked', () => {
    const { session, events } = createSession();
    expect(session.enterArea('aquarium-plaza')).toBe(false);
    expect(session.enterArea('lagoon-key')).toBe(true);
    session.step(frame());
    session.bus.emit({ type: 'area/exited', area: 'lagoon-key', target: 'aquarium-plaza' });
    session.step(frame());
    expect(session.area).toBe('lagoon-key');

    session.save.areas['aquarium-plaza'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    session.bus.emit({ type: 'area/exited', area: 'skyrail-heights', target: 'aquarium-plaza' });
    session.step(frame());
    expect(session.area).toBe('lagoon-key');
    session.bus.emit({ type: 'area/exited', area: 'lagoon-key', target: 'aquarium-plaza' });
    session.step(frame());
    expect(session.area).toBe('aquarium-plaza');
    session.step(frame());
    expect(ofType(events, 'area/entered').map((e) => e.area)).toEqual(['lagoon-key', 'aquarium-plaza']);
    expect(session.save.currentArea).toBe('aquarium-plaza');
  });

  it(
    'keeps restoredPercent in step with the sim and never lowers it',
    () => {
      const save = createEmptySave();
      save.areas['aquarium-plaza'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
      const { session } = createSession({ save });
      session.enterArea('aquarium-plaza');
      driveFastLine(session);
      const painted = session.sim?.glossField.restoredPercent ?? 0;
      expect(painted).toBeGreaterThan(0);
      expect(save.areas['aquarium-plaza']?.restoredPercent).toBeCloseTo(painted, 6);
      session.enterArea('aquarium-plaza');
      session.step(frame());
      expect(save.areas['aquarium-plaza']?.restoredPercent).toBeCloseTo(painted, 6);
    },
    PHYSICS_TIMEOUT_MS,
  );
});

describe('area exits', () => {
  it('ignores an exit to an unlocked area that has no level', () => {
    const save = createEmptySave();
    save.areas['aquarium-plaza'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    const all = fixtureLevels();
    const levels = { has: (area: AreaId) => area !== 'aquarium-plaza', get: (area: AreaId) => all.get(area) };
    const { session, events } = createSession({ save, levels });
    session.enterArea('lagoon-key');
    session.bus.emit({ type: 'area/exited', area: 'lagoon-key', target: 'aquarium-plaza' });
    expect(() => session.step(frame())).not.toThrow();
    expect(session.area).toBe('lagoon-key');
    expect(ofType(events, 'area/entered')).toHaveLength(1);
  });
});

describe('autosave', () => {
  it('keeps the highest-priority reason when several land in one call', () => {
    const save = createEmptySave();
    save.areas['aquarium-plaza'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    const { session, sink } = createSession({ save });
    session.enterArea('lagoon-key');
    session.bus.emit({ type: 'checkpoint/reached', checkpointId: 'cp-floor-2' });
    session.bus.emit({ type: 'area/exited', area: 'lagoon-key', target: 'aquarium-plaza' });
    session.step(frame());
    expect(sink.reasons()).toEqual(['area', 'area']);
  });

  it(
    'saves on area change and checkpoint, and resumes at the checkpoint',
    () => {
      const { session, sink } = createSession();
      session.enterArea('lagoon-key');
      expect(sink.reasons()).toEqual(['area']);
      driveFastLine(session, () => session.save.lastCheckpointId !== null);
      const last = sink.calls.at(-1);
      expect(last?.reason).toBe('checkpoint');
      expect(last?.data.lastCheckpointId).toBe('cp-floor-2');
      // The sink gets a copy, not the live save.
      expect(last?.data).not.toBe(session.save);

      const resumed = createSession({ save: structuredClone(last?.data) });
      expect(resumed.session.resume()).toBe(true);
      expect(resumed.session.sim?.checkpointId).toBe('cp-floor-2');
    },
    PHYSICS_TIMEOUT_MS,
  );

  it('saves on quest completion and on boot seen, once each', () => {
    const { session, sink } = createSession();
    session.enterArea('lagoon-key');
    session.step(frame());
    session.story.startDialogue('ada-wake-up');
    session.closeDialogue();
    session.bus.emit({ type: 'trigger/entered', triggerId: 'lk-dock-gate' });
    session.bus.emit({ type: 'orb/delivered', deliveryId: 'lk-first-orb', seconds: 30 });
    session.story.startDialogue('ada-clarity-news');
    session.closeDialogue();
    expect(session.save.quests['main-first-sync']).toBe('completed');
    expect(sink.reasons().at(-1)).toBe('quest');
    expect(sink.calls.at(-1)?.data.chapter).toBe(1);
    session.markBootSeen();
    session.markBootSeen();
    expect(sink.reasons().filter((r) => r === 'boot')).toHaveLength(1);
    expect(session.save.bootSeen).toBe(true);
  });
});

describe('pause', () => {
  it('passes through to the sim and survives area changes', () => {
    const { session, events } = createSession();
    session.enterArea('lagoon-key');
    session.step(frame());
    session.setPaused(true);
    session.setPaused(true);
    expect(ofType(events, 'game/paused')).toEqual([{ type: 'game/paused', paused: true }]);
    const tick = session.sim?.tick;
    const playtime = session.save.playtimeSeconds;
    stepFor(session, 0.5);
    expect(session.sim?.tick).toBe(tick);
    expect(session.save.playtimeSeconds).toBe(playtime);
    session.enterArea('lagoon-key');
    expect(session.sim?.paused).toBe(true);
    session.setPaused(false);
    session.step(frame());
    expect(session.sim?.tick).toBe(1);
  });
});

describe('Dash ghosts', () => {
  it(
    'generates the same ghost every time, slower than the autopilot by the handicap',
    () => {
      const a = createDashGhostSource()(loadFixtureCourse(), ROUTE_ID);
      const b = createDashGhostSource()(loadFixtureCourse(), ROUTE_ID);
      if (!a || !b) throw new Error('no Dash ghost');
      expect(a.seconds).toBe(b.seconds);
      expect(Array.from(a.frames)).toEqual(Array.from(b.frames));
      const raw = runAutopilot(new GameSim(loadFixtureCourse(), new EventBus()), ROUTE_ID, { maxSeconds: 60 });
      expect(raw.finished).toBe(true);
      expect(a.seconds).toBeCloseTo(raw.seconds * DASH_GHOST.timeScale, 6);
      expect(a.frames.length / 4).toBe(Math.round(raw.seconds * 64 * DASH_GHOST.timeScale));
      const warnings: string[] = [];
      expect(generateDashGhost(loadFixtureCourse(), 'no-such-route', (m) => warnings.push(m))).toBeNull();
      expect(warnings).toEqual(['Dash ghost lagoon-key/no-such-route: no such route']);
    },
    PHYSICS_TIMEOUT_MS,
  );

  it('caches per level and route', () => {
    let calls = 0;
    const source = createDashGhostSource((_level, routeId): Ghost => {
      calls++;
      return { routeId, tickRate: 64, seconds: 1, frames: new Float32Array(4) };
    });
    const level = loadFixtureCourse();
    source(level, ROUTE_ID);
    source(level, ROUTE_ID);
    expect(calls).toBe(1);
  });

  it(
    'races Dash from the first tick, stores the beaten run and lists it in the save',
    () => {
      const store = new MemoryGhostStore();
      const levels = fixtureLevels();
      const bus = new EventBus((error) => {
        throw error;
      });
      const session = new GameSession({ levels, bus, ghostStore: store, ghostRoutes: () => [ROUTE_ID] });
      const events: { type: string; ghost?: boolean; beatGhost?: boolean | null }[] = [];
      bus.on('route/started', (e) => events.push(e));
      bus.on('route/finished', (e) => events.push(e));
      session.enterArea('lagoon-key');
      driveFastLine(session);
      expect(events[0]).toMatchObject({ type: 'route/started', ghost: true });
      expect(events.at(-1)).toMatchObject({ type: 'route/finished', beatGhost: true });
      expect(session.save.ghostRoutes).toEqual([ROUTE_ID]);
      expect(store.get(ROUTE_ID)?.routeId).toBe(ROUTE_ID);
    },
    PHYSICS_TIMEOUT_MS,
  );
});
