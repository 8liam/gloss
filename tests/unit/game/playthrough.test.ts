import { describe, expect, it } from 'vitest';
import {
  AREA_IDS,
  createEmptySave,
  ENDING_IDS,
  EventBus,
  LevelSchema,
  WalkthroughSchema,
  type AreaId,
  type Walkthrough,
  type WalkthroughInput,
} from '../../../src/lib/contracts';
import { GameSession } from '../../../src/lib/game';
import {
  chapterOrder,
  mainQuestOf,
  PlaythroughDriver,
  PlaythroughError,
  registryLevels,
  runPlaythrough,
  type LegReport,
} from '../../../src/lib/game/playthrough';
import { getStoryData } from '../../../src/lib/story';
import { availableAreas, getWalkthrough } from '../../../src/levels/registry';
import { FIXTURE_COURSE } from '../../fixtures/fixture-course';
import { createSession, driveStory, fixtureLevels, ofType } from './helpers';

const PLAYTHROUGH_TIMEOUT_MS = 600_000;
const AREA_TIMEOUT_MS = 300_000;
const PHYSICS_TIMEOUT_MS = 60_000;

const ready = availableAreas().filter((area) => getWalkthrough(area) !== undefined);
const allReady = AREA_IDS.every((area) => ready.includes(area));

describe('chapter order', () => {
  it('starts at the hub and visits each area once, in main-quest chapter order', () => {
    expect(chapterOrder()).toEqual([...AREA_IDS]);
    expect(AREA_IDS.every((a) => mainQuestOf(a) !== undefined)).toBe(true);
  });
});

describe.skipIf(!allReady)(`full playthrough (skipped: needs a level and walkthrough for all six areas on main, have ${ready.length})`, () => {
  for (const target of ENDING_IDS) {
    it(
      `wins the ${target} ending from a fresh save`,
      () => {
        const report = runPlaythrough({ target });
        expect(report.ending).toBe(target);
        expect(report.warnings).toEqual([]);
        expect(requiredSkips(report.legs)).toEqual([]);
        expect(report.questsCompleted).toEqual(expect.arrayContaining(AREA_IDS.flatMap((a) => mainQuestOf(a) ?? [])));
        if (target === 'fork') expect(report.questsCompleted).toHaveLength(getStoryData().quests.length);
      },
      PLAYTHROUGH_TIMEOUT_MS,
    );
  }

  it(
    'is deterministic: two archive runs give equal reports',
    () => {
      expect(runPlaythrough({ target: 'archive' })).toEqual(runPlaythrough({ target: 'archive' }));
    },
    PLAYTHROUGH_TIMEOUT_MS * 2,
  );
});

describe('level registry', () => {
  it('has a walkthrough for every area that has a level', () => {
    expect(availableAreas().filter((area) => getWalkthrough(area) === undefined)).toEqual([]);
  });
});

/** Then-steps skipped on required legs. Optional legs may skip (an NPC with nothing to say yet). */
function requiredSkips(legs: readonly LegReport[], walkthroughOf: (area: AreaId) => Walkthrough | undefined = getWalkthrough): string[] {
  const optional = new Set(AREA_IDS.flatMap((area) => (walkthroughOf(area)?.legs ?? []).filter((l) => l.optional).map((l) => `${area}/${l.id}`)));
  return legs.filter((l) => !optional.has(`${l.area}/${l.legId}`)).flatMap((l) => l.skipped.map((s) => `${l.area}/${l.legId}: ${s}`));
}

/** Quest statuses and active objective positions: changes when the player makes story progress. */
function storyProgress(session: GameSession): string {
  const objectives = session.story.activeObjectives().map((a) => `${a.questId}#${a.objectiveIndex}`);
  return JSON.stringify({ quests: session.save.quests, objectives, chapter: session.save.chapter });
}

/** A save at the area's chapter, with every earlier main quest done (story-only, on fixture levels). */
function saveAtChapterOf(area: AreaId) {
  const chapter = getStoryData().quests.find((q) => q.kind === 'main' && q.area === area)?.chapter ?? 0;
  const { session } = createSession();
  session.enterArea('lagoon-key');
  driveStory(session, { finalChoice: 'archive', includeSide: false, untilChapter: chapter });
  const save = structuredClone(session.save);
  session.dispose();
  return save;
}

describe.runIf(ready.length > 0)('existing areas: required walkthrough legs complete', () => {
  for (const area of ready) {
    it(
      area,
      () => {
        const bus = new EventBus((error) => {
          throw error;
        });
        const session = new GameSession({ levels: registryLevels, bus, save: saveAtChapterOf(area) });
        const driver = new PlaythroughDriver(session, 'archive');
        const walkthrough = getWalkthrough(area);
        if (!walkthrough) throw new Error(`no walkthrough for ${area}`);
        expect(session.enterArea(area)).toBe(true);
        const before = storyProgress(session);
        driver.playLegs(walkthrough, false);
        expect(driver.legs.map((l) => l.legId)).toEqual(walkthrough.legs.filter((l) => !l.optional).map((l) => l.id));
        expect(driver.legs.flatMap((l) => l.skipped)).toEqual([]);
        // Every area must reach a milestone: an objective done or a quest status changed.
        expect(storyProgress(session)).not.toBe(before);
        const main = mainQuestOf(area);
        // The hub's chapter-0 main completes in the hub; other mains may also need hub re-runs, so only the hub is strict.
        if (area === 'lagoon-key' && main) expect(session.save.quests[main]).toBe('completed');
      },
      AREA_TIMEOUT_MS,
    );
  }
});

const FIXTURE_WALKTHROUGH: WalkthroughInput = {
  area: 'lagoon-key',
  legs: [
    {
      id: 'fixture-line',
      splineId: 'fast-line',
      maxSeconds: 30,
      hints: FIXTURE_COURSE.routes?.[0]?.hints ?? [],
      then: [{ kind: 'interact', entityId: 'deck-kiosk' }, { kind: 'wait', seconds: 0.5 }],
    },
    { id: 'side-trip', splineId: 'yard-patrol', maxSeconds: 5, optional: true },
  ],
};

describe('playthrough driver on the fixture course', () => {
  it(
    'drives a leg through real physics, walks to an interact entity and presses it',
    () => {
      const { session, events } = createSession();
      const driver = new PlaythroughDriver(session, 'archive');
      session.enterArea('lagoon-key');
      driver.playLegs(WalkthroughSchema.parse(FIXTURE_WALKTHROUGH), false);
      expect(driver.legs.map((l) => l.legId)).toEqual(['fixture-line']);
      expect(driver.legs[0]).toMatchObject({ respawns: 0, skipped: [] });
      expect(events).toContainEqual({ type: 'interact', entityId: 'deck-kiosk', event: 'kiosk-used' });
      expect(driver.areas.get('lagoon-key')?.visits).toBe(1);
    },
    PHYSICS_TIMEOUT_MS,
  );

  it(
    'gives equal leg reports on two fixture runs',
    () => {
      const run = (): LegReport[] => {
        const { session } = createSession();
        const driver = new PlaythroughDriver(session, 'archive');
        session.enterArea('lagoon-key');
        driver.playLegs(WalkthroughSchema.parse(FIXTURE_WALKTHROUGH), false);
        return driver.legs;
      };
      expect(run()).toEqual(run());
    },
    PHYSICS_TIMEOUT_MS * 2,
  );

  it('fails a leg whose spline starts far above the player', () => {
    const levels = fixtureLevels((level) => level.splines.push({ id: 'sky-line', closed: false, points: [[64, 400, 0], [600, 400, 0]] }));
    const { session } = createSession({ levels });
    const driver = new PlaythroughDriver(session, 'archive');
    session.enterArea('lagoon-key');
    const sky = WalkthroughSchema.parse({ area: 'lagoon-key', legs: [{ id: 'sky-leg', splineId: 'sky-line', maxSeconds: 5 }] });
    expect(() => driver.playLegs(sky, false)).toThrow(/lagoon-key leg "sky-leg": player is \d+u above or below the spline start/);
  });

  it('fails loudly, naming the leg, when a leg cannot start or a choice is not offered', () => {
    const { session } = createSession();
    const driver = new PlaythroughDriver(session, 'archive');
    session.enterArea('lagoon-key');
    const far = WalkthroughSchema.parse({ area: 'lagoon-key', legs: [{ id: 'far-leg', splineId: 'yard-patrol', maxSeconds: 5 }] });
    expect(() => driver.playLegs(far, false)).toThrow(/lagoon-key leg "far-leg": player is \d+u from the spline start/);
    const choose = WalkthroughSchema.parse({
      area: 'lagoon-key',
      legs: [{ id: 'ask', splineId: 'fast-line', maxSeconds: 30, hints: FIXTURE_COURSE.routes?.[0]?.hints ?? [], then: [{ kind: 'choose', choiceId: 'final-choice', option: 'from-playthrough' }] }],
    });
    session.enterArea('lagoon-key');
    expect(() => driver.playLegs(choose, false)).toThrow(PlaythroughError);
  });

  it(
    'runs a whole playthrough on fixture levels until the first stall, and reports it',
    () => {
      const levels = fixtureLevels();
      expect(LevelSchema.safeParse(levels.get('the-cloud')).success).toBe(true);
      expect(() =>
        runPlaythrough({ target: 'archive', levels, walkthroughs: () => WalkthroughSchema.parse(FIXTURE_WALKTHROUGH) }),
      ).toThrow(/lagoon-key: main quest "main-first-sync" did not complete/);
    },
    PHYSICS_TIMEOUT_MS,
  );

  it(
    'walks into the exit trigger so the sim emits area/exited, and refuses closed or exitless areas',
    () => {
      const save = createEmptySave();
      save.areas['aquarium-plaza'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
      const { session, events } = createSession({ save });
      const driver = new PlaythroughDriver(session, 'archive');
      session.enterArea('lagoon-key');
      driver.playLegs(WalkthroughSchema.parse(FIXTURE_WALKTHROUGH), false);
      driver.travel('aquarium-plaza');
      expect(session.area).toBe('aquarium-plaza');
      expect(ofType(events, 'area/exited')).toEqual([{ type: 'area/exited', area: 'lagoon-key', target: 'aquarium-plaza' }]);
      expect(driver.legs.at(-1)).toMatchObject({ area: 'lagoon-key', legId: 'travel-aquarium-plaza', respawns: 0 });
      expect(driver.warnings).toEqual([]);
      expect(() => driver.travel('skyrail-heights')).toThrow(/cannot enter skyrail-heights from aquarium-plaza: area is locked/);
      save.areas['skyrail-heights'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
      expect(() => driver.travel('skyrail-heights')).toThrow(/aquarium-plaza has no area-exit trigger to skyrail-heights/);
      expect(session.area).toBe('aquarium-plaza');
    },
    PHYSICS_TIMEOUT_MS,
  );

  it('enters directly with a warning only when allowDirectEnter is set', () => {
    const save = createEmptySave();
    save.areas['skyrail-heights'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    const { session } = createSession({ save });
    const driver = new PlaythroughDriver(session, 'archive', { allowDirectEnter: true });
    session.enterArea('lagoon-key');
    driver.travel('skyrail-heights');
    expect(session.area).toBe('skyrail-heights');
    expect(driver.warnings).toEqual(['lagoon-key has no area-exit trigger to skyrail-heights; entered skyrail-heights directly']);
  });

  it(
    'follows an authored exit-<target> spline to the trigger',
    () => {
      const levels = fixtureLevels((level) => {
        level.splines.push({ id: 'exit-aquarium-plaza', closed: false, points: [[5030, -184, 200], [5500, -184, 150], [5750, -184, 0]] });
        level.triggers.push({ id: 'exit-marker', kind: 'event', min: [5450, -192, 120], max: [5550, 0, 220], event: 'exit-path' });
      });
      const save = createEmptySave();
      save.areas['aquarium-plaza'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
      const { session, events } = createSession({ save, levels });
      const driver = new PlaythroughDriver(session, 'archive');
      session.enterArea('lagoon-key');
      driver.playLegs(WalkthroughSchema.parse(FIXTURE_WALKTHROUGH), false);
      driver.travel('aquarium-plaza');
      expect(session.area).toBe('aquarium-plaza');
      expect(ofType(events, 'trigger/entered').map((e) => e.event)).toContain('exit-path');
    },
    PHYSICS_TIMEOUT_MS,
  );

  it(
    'refuses the final choice on a fork run while areas or fish are missing',
    () => {
      const levels = fixtureLevels((level) =>
        level.entities.push({ type: 'npc', id: 'npc-judge', position: [5300, -192, 60], yaw: 0, characterId: 'ada', dialogueId: 'final-council' }),
      );
      const { session } = createSession({ levels });
      const driver = new PlaythroughDriver(session, 'fork');
      session.enterArea('lagoon-key');
      const walkthrough = WalkthroughSchema.parse({
        area: 'lagoon-key',
        legs: [
          {
            id: 'to-council',
            splineId: 'fast-line',
            maxSeconds: 30,
            hints: FIXTURE_COURSE.routes?.[0]?.hints ?? [],
            then: [
              { kind: 'interact', entityId: 'npc-judge' },
              { kind: 'choose', choiceId: 'final-choice', option: 'from-playthrough' },
            ],
          },
        ],
      });
      expect(() => driver.playLegs(walkthrough, true)).toThrow(/fork is out of reach before the final choice\. Areas: aquarium-plaza at 0%.*Missing fish: chrome-clownfish/);
      expect(session.dialogue()?.id).toBe('final-council');
    },
    PHYSICS_TIMEOUT_MS,
  );
});
