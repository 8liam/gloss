import { createEmptySave, EventBus, HUB_AREA_ID, type AreaId } from '../../contracts';
import { availableAreas, getLevel, getWalkthrough } from '../../../levels/registry';
import { getStoryData } from '../../story';
import { GameSession } from '../game-session';
import { createDashGhostSource } from '../ghosts/dash-ghost';
import type { LevelSource } from '../game.types';
import { chapterOrder, mainQuestOf, PlaythroughDriver } from './playthrough-driver';
import type { PlaythroughOptions, PlaythroughReport, WalkthroughSource } from './playthrough.types';

/** Levels from src/levels/registry.ts. */
export const registryLevels: LevelSource = {
  has: (area) => availableAreas().includes(area),
  get: (area) => getLevel(area),
};

export const registryWalkthroughs: WalkthroughSource = (area) => getWalkthrough(area);

/**
 * Win GLOSS from a fresh save through real physics. Areas run in story
 * chapter order. Each area is entered through its hub exit, its walkthrough
 * legs run (optional legs too when aiming for 'fork'), then the player
 * returns to the hub and re-runs the hub legs so hub quests that opened
 * since complete. Throws a PlaythroughError naming the leg or quest that
 * stalled; returns a report once the target ending is reached.
 */
export function runPlaythrough(options: PlaythroughOptions): PlaythroughReport {
  const levels = options.levels ?? registryLevels;
  const walkthroughs = options.walkthroughs ?? registryWalkthroughs;
  const bus =
    options.bus ??
    new EventBus((error) => {
      throw error;
    });
  const ghostWarnings: string[] = [];
  const dashGhosts = createDashGhostSource(undefined, (message) => ghostWarnings.push(message));
  const session = new GameSession({ levels, bus, dashGhosts, save: createEmptySave(), ...(options.sink ? { sink: options.sink } : {}) });
  const driver = new PlaythroughDriver(session, options.target, { allowDirectEnter: options.allowDirectEnter === true });
  const includeOptional = options.target === 'fork';
  const walkthroughOf = (area: AreaId) => walkthroughs(area) ?? driver.fail(`no walkthrough for ${area}`);
  const ended = (): boolean => session.state === 'ending';
  const hubLegs = (): void => driver.playLegs(walkthroughOf(HUB_AREA_ID), includeOptional);

  try {
    for (const area of chapterOrder()) {
      if (ended()) break;
      if (area === HUB_AREA_ID) {
        if (!session.enterArea(HUB_AREA_ID)) driver.fail('hub would not load');
        hubLegs();
      } else {
        driver.travel(area);
        driver.playLegs(walkthroughOf(area), includeOptional);
        if (ended()) break;
        driver.travel(HUB_AREA_ID);
        hubLegs();
      }
      const main = mainQuestOf(area);
      if (main && session.save.quests[main] !== 'completed')
        driver.fail(`${area}: main quest "${main}" did not complete (status ${session.save.quests[main] ?? 'locked'})`);
    }
    if (options.target === 'fork') {
      const open = getStoryData()
        .quests.filter((q) => session.save.quests[q.id] !== 'completed')
        .map((q) => `${q.id} (${session.save.quests[q.id] ?? 'locked'})`);
      if (open.length) driver.fail(`fork playthrough left quests incomplete: ${open.join(', ')}`);
    }
    if (session.ending !== options.target)
      driver.fail(`playthrough for "${options.target}" ended with ${session.ending ?? 'no ending'}`);
    return {
      target: options.target,
      ending: session.ending,
      areas: [...driver.areas.values()],
      legs: driver.legs,
      questsCompleted: driver.questsCompleted,
      warnings: [...driver.warnings, ...ghostWarnings],
      totalSeconds: driver.totalSeconds,
    };
  } finally {
    driver.dispose();
    session.dispose();
  }
}
