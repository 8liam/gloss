import { describe, expect, it } from 'vitest';
import { createEmptySave, EventBus, LevelSchema, type AreaId, type GameEvent, type Level, type SaveData } from '../../../src/lib/contracts';
import { GameSession, type LevelSource } from '../../../src/lib/game';
import { PlaythroughDriver } from '../../../src/lib/game/playthrough';
import { PLAYTHROUGH } from '../../../src/lib/game/playthrough/playthrough.config';
import { EXIT_GATES } from '../../../src/levels/lagoon-key/lagoon-key.layout';
import { getLevel, getWalkthrough } from '../../../src/levels/registry';
import { FIXTURE_COURSE } from '../../fixtures/fixture-course';

/**
 * The hub through the real playthrough driver, the way runPlaythrough plays
 * it: walkthrough legs (the driver stops 128u short of each leg end), then
 * `travel` down a pier, which walks the `exit-<area>` spline into the
 * area-exit trigger. Other areas load the fixture course so the session can
 * switch to them.
 */
const HUB: AreaId = 'lagoon-key';
const TIMEOUT_MS = 120_000;
const GUPPY_QUEST = 'fish-glass-guppy';
const GUPPY_PREREQUISITE = 'fish-chrome-clownfish';
/** fish-glass-guppy is a chapter 1 quest. */
const GUPPY_CHAPTER = 1;

function levels(): LevelSource {
  const cache = new Map<AreaId, Level>();
  return {
    has: () => true,
    get: (area) => {
      if (area === HUB) return getLevel(HUB);
      const cached = cache.get(area) ?? LevelSchema.parse({ ...FIXTURE_COURSE, id: area });
      cache.set(area, cached);
      return cached;
    },
  };
}

interface HubRun {
  readonly events: GameEvent[];
  readonly session: GameSession;
  readonly driver: PlaythroughDriver;
}

function playHub(includeOptional: boolean, save: SaveData = createEmptySave()): HubRun {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  const session = new GameSession({ levels: levels(), bus, save, dashGhosts: () => null });
  const driver = new PlaythroughDriver(session, 'archive');
  const walkthrough = getWalkthrough(HUB);
  if (!walkthrough) throw new Error('no lagoon-key walkthrough');
  expect(session.enterArea(HUB)).toBe(true);
  driver.playLegs(walkthrough, includeOptional);
  return { events, session, driver };
}

function leaveHub(run: HubRun, target: AreaId): void {
  const area = run.session.save.areas[target];
  if (area) area.unlocked = true;
  else run.session.save.areas[target] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
  run.driver.travel(target);
  expect(run.events).toContainEqual({ type: 'area/exited', area: HUB, target });
  expect(run.session.area).toBe(target);
}

const triggered = (events: readonly GameEvent[]): Set<string> =>
  new Set(events.flatMap((e) => (e.type === 'trigger/entered' ? [e.triggerId] : [])));

describe('lagoon-key through the playthrough driver', () => {
  const times: string[] = [];

  for (const { area } of EXIT_GATES) {
    it(
      `walks exit-${area} from the end of the required legs into its trigger`,
      () => {
        const run = playHub(false);
        expect(run.session.save.quests['main-first-sync']).toBe('completed');
        const before = run.events.length;
        leaveHub(run, area);
        const pickedUp = run.events.slice(before).some((e) => e.type === 'orb/picked-up');
        // Only the skyrail line, straight down the middle pier, runs over the first orb's pickup.
        expect(pickedUp).toBe(area === 'skyrail-heights');
        const travel = run.driver.legs.find((l) => l.legId === `travel-${area}`);
        expect(travel?.respawns).toBe(0);
        expect(travel?.seconds).toBeLessThan(PLAYTHROUGH.travelSeconds);
        times.push(`exit-${area}: ${travel?.seconds.toFixed(2)}s / ${PLAYTHROUGH.travelSeconds}s`);
      },
      TIMEOUT_MS,
    );
  }

  it(
    'plays every optional leg, then leaves from the same gate',
    () => {
      const run = playHub(true);
      const fired = triggered(run.events);
      for (const id of [
        'lk-dock-gate',
        'lk-lighthouse-door',
        'lk-confident-clock-ledge',
        'lk-turbine-1-top',
        'lk-turbine-2-top',
        'lk-turbine-3-top',
        'lk-filter-1',
        'lk-filter-2',
        'lk-filter-3',
        'lk-kite-dune-1',
        'lk-kite-dune-2',
        'lk-kite-landing',
        'lk-glass-guppy-sandbar',
      ])
        expect(fired.has(id), `trigger ${id}`).toBe(true);
      const delivered = run.events.flatMap((e) => (e.type === 'orb/delivered' ? [e.deliveryId] : []));
      expect(delivered).toEqual(['lk-first-orb', 'lk-ferry-north', 'lk-ferry-south']);
      expect(run.driver.legs.every((l) => l.respawns === 0)).toBe(true);
      leaveHub(run, 'the-cloud');
      console.info(['lagoon-key exit times:', ...times.map((t) => `  ${t}`)].join('\n'));
    },
    TIMEOUT_MS,
  );

  it(
    'tolerates the guppy legs before chapter 1: the fish is kept and the quest completes on a later pass',
    () => {
      const first = playHub(true);
      const save = first.session.save;
      // No quest is active on the first pass, but the pickup has no quest gate: the story keeps the fish.
      expect(save.fish).toContain('glass-guppy');
      expect(save.quests[GUPPY_QUEST]).not.toBe('completed');
      expect(first.events.some((e) => e.type === 'quest/started' && e.questId === GUPPY_QUEST)).toBe(false);
      first.session.dispose();

      // As if Aquarium Plaza's clownfish was rescued, then the runner re-runs the hub legs.
      save.chapter = Math.max(save.chapter, GUPPY_CHAPTER);
      save.quests[GUPPY_PREREQUISITE] = 'completed';
      const second = playHub(true, save);
      expect(second.session.save.quests[GUPPY_QUEST]).toBe('completed');
    },
    TIMEOUT_MS,
  );
});
