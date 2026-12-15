import { describe, expect, it } from 'vitest';
import { AREA_IDS, ENDING_IDS, LevelSchema, WalkthroughSchema, type AreaId, type WalkthroughInput } from '../../../src/lib/contracts';
import { GameSession } from '../../../src/lib/game';
import {
  chapterOrder,
  mainQuestOf,
  PlaythroughDriver,
  PlaythroughError,
  registryLevels,
  runPlaythrough,
} from '../../../src/lib/game/playthrough';
import { getStoryData } from '../../../src/lib/story';
import { availableAreas, getWalkthrough } from '../../../src/levels/registry';
import { FIXTURE_COURSE } from '../../fixtures/fixture-course';
import { createSession, driveStory, fixtureLevels } from './helpers';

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
        expect(report.questsCompleted).toEqual(expect.arrayContaining(AREA_IDS.flatMap((a) => mainQuestOf(a) ?? [])));
        if (target === 'fork') expect(report.questsCompleted).toHaveLength(getStoryData().quests.length);
      },
      PLAYTHROUGH_TIMEOUT_MS,
    );
  }
});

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
        const session = new GameSession({ levels: registryLevels, save: saveAtChapterOf(area) });
        const driver = new PlaythroughDriver(session, 'archive');
        const walkthrough = getWalkthrough(area);
        if (!walkthrough) throw new Error(`no walkthrough for ${area}`);
        expect(session.enterArea(area)).toBe(true);
        driver.playLegs(walkthrough, false);
        expect(driver.legs.map((l) => l.legId)).toEqual(walkthrough.legs.filter((l) => !l.optional).map((l) => l.id));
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
      expect(events).toContainEqual({ type: 'interact', entityId: 'deck-kiosk', event: 'kiosk-used' });
      expect(driver.areas.get('lagoon-key')?.visits).toBe(1);
    },
    PHYSICS_TIMEOUT_MS,
  );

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
});
