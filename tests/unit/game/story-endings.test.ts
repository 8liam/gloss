import { describe, expect, it } from 'vitest';
import { AREA_IDS } from '../../../src/lib/contracts';
import { getStoryData } from '../../../src/lib/story';
import { createSession, driveStory } from './helpers';

/**
 * Story-only fallback: every ending through the session's own plumbing
 * (unlock-gated area entry, dialogue close and choice, autosave) with no
 * physics. Covers the glue until every area's level and walkthrough land.
 */
describe('story endings through the session (no physics)', () => {
  it('archive: main quests only, final choice archive', () => {
    const { session, sink } = createSession();
    session.enterArea('lagoon-key');
    driveStory(session, { finalChoice: 'archive', includeSide: false });
    expect(session.state).toBe('ending');
    expect(session.ending).toBe('archive');
    expect(sink.reasons().at(-1)).toBe('ending');
    expect(sink.calls.at(-1)?.data.ending).toBe('archive');
    expect(sink.reasons()).toContain('quest');
    expect(sink.reasons()).toContain('area');
  });

  it('update: main quests only, final choice update', () => {
    const { session } = createSession();
    session.enterArea('lagoon-key');
    driveStory(session, { finalChoice: 'update', includeSide: false });
    expect(session.ending).toBe('update');
    expect(session.save.endingsSeen).toEqual(['update']);
  });

  it('fork: every quest, every fish, every area restored, either option', () => {
    const { session } = createSession();
    session.enterArea('lagoon-key');
    driveStory(session, { finalChoice: 'archive', includeSide: true, restoreAll: true });
    expect(session.ending).toBe('fork');
    const quests = getStoryData().quests;
    expect(quests.filter((q) => session.save.quests[q.id] !== 'completed').map((q) => q.id)).toEqual([]);
    expect(AREA_IDS.every((a) => session.save.areas[a]?.restoredPercent === 100)).toBe(true);
  });

  it('falls back to the chosen ending when one area is short of 100%', () => {
    const { session } = createSession();
    session.enterArea('lagoon-key');
    driveStory(session, { finalChoice: 'update', includeSide: true });
    expect(session.ending).toBe('update');
  });
});
