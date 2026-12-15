import { describe, expect, it } from 'vitest';
import { EventBus, LevelSchema, WalkthroughSchema, type AreaId, type Level } from '../../../src/lib/contracts';
import { GameSession, type LevelSource } from '../../../src/lib/game';
import { PlaythroughDriver } from '../../../src/lib/game/playthrough';
import { getStoryData } from '../../../src/lib/story';
import { level } from '../../../src/levels/aquarium-plaza/aquarium-plaza.level';
import { walkthrough } from '../../../src/levels/aquarium-plaza/aquarium-plaza.walkthrough';
import { createSession, driveStory, fixtureLevels } from '../game/helpers';

const AREA: AreaId = 'aquarium-plaza';
const TIMEOUT_MS = 300_000;
/** A leg must finish inside this share of its maxSeconds, so it never passes by a hair. */
const LEG_MARGIN = 0.9;
/** Main-quest restore objective (DESIGN.md, main-plaza-reboot). */
const RESTORE_TARGET = 60;
const AREA_QUESTS = getStoryData()
  .quests.filter((q) => q.area === AREA)
  .map((q) => q.id);

/** This area for real; every other area (the hub included) is the fixture course. */
function levels(): LevelSource {
  const fixtures = fixtureLevels();
  const plaza: Level = LevelSchema.parse(level);
  return { has: () => true, get: (area) => (area === AREA ? plaza : fixtures.get(area)) };
}

/** A save at this area's chapter with every earlier main quest done (story only, on fixture levels). */
function saveAtChapter() {
  const chapter = getStoryData().quests.find((q) => q.kind === 'main' && q.area === AREA)?.chapter ?? 0;
  const { session } = createSession();
  session.enterArea('lagoon-key');
  driveStory(session, { finalChoice: 'archive', includeSide: false, untilChapter: chapter });
  const save = structuredClone(session.save);
  session.dispose();
  return save;
}

describe('aquarium-plaza walkthrough', () => {
  it(
    'plays every leg through the playthrough driver, finishes every area quest and walks home',
    () => {
      const plan = WalkthroughSchema.parse(walkthrough);
      const bus = new EventBus((error) => {
        throw error;
      });
      const session = new GameSession({ levels: levels(), bus, save: saveAtChapter() });
      const driver = new PlaythroughDriver(session, 'fork');
      expect(session.enterArea(AREA)).toBe(true);

      driver.playLegs(plan, true);

      const table = driver.legs.map((l) => {
        const leg = plan.legs.find((p) => p.id === l.legId);
        const kind = leg?.optional ? 'optional' : 'required';
        return `${l.legId.padEnd(20)} ${kind} ${l.seconds.toFixed(2).padStart(6)} s / ${leg?.maxSeconds ?? '?'} s, respawns ${l.respawns}`;
      });
      console.info(table.join('\n'));

      expect(driver.legs.map((l) => l.legId)).toEqual(plan.legs.map((l) => l.id));
      for (const report of driver.legs) {
        const maxSeconds = plan.legs.find((l) => l.id === report.legId)?.maxSeconds ?? 0;
        expect(report.respawns, `${report.legId} respawns`).toBe(0);
        expect(report.skipped, `${report.legId} skipped steps`).toEqual([]);
        expect(report.seconds, `${report.legId} seconds`).toBeLessThan(maxSeconds * LEG_MARGIN);
      }

      expect(session.save.areas[AREA]?.restoredPercent ?? 0).toBeGreaterThanOrEqual(RESTORE_TARGET);
      for (const questId of AREA_QUESTS) expect(session.save.quests[questId], questId).toBe('completed');
      expect(session.save.fish).toEqual(expect.arrayContaining(['chrome-clownfish', 'bevel-tetra']));
      expect(session.save.gadgets).toContain('weather-gadget');
      expect(session.save.wallpapers).toContain('bubble-dawn');

      driver.travel('lagoon-key');
      expect(session.area).toBe('lagoon-key');
      driver.dispose();
    },
    TIMEOUT_MS,
  );
});
