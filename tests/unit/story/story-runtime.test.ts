import { describe, expect, it } from 'vitest';
import { AREA_IDS, createEmptySave, type GameEvent } from '../../../src/lib/contracts';
import { FINAL_CHOICE_ID, PIP_SITUATIONS, getStoryData } from '../../../src/lib/story';
import { createHarness, playthrough } from './story-harness';

const FULL = 100;
const ALMOST_FULL = 99;
const SEED = 42;
const SAMPLE_COUNT = 20;
const MISSING_FISH = 'captain';

const endingsOf = (events: GameEvent[]): string[] =>
  events.flatMap((e) => (e.type === 'ending/reached' ? [e.ending] : []));

function restoreAll(h: ReturnType<typeof createHarness>, percent: number): void {
  AREA_IDS.forEach((area) => h.bus.emit({ type: 'area/restored', area, percent }));
}

describe('StoryRuntime', () => {
  it('starts the tutorial main quest on a fresh save', () => {
    const h = createHarness();
    expect(h.save.quests['main-first-sync']).toBe('active');
    expect(h.runtime.activeObjectives()[0]?.objective).toEqual({ kind: 'talk', characterId: 'ada', dialogueId: 'ada-wake-up' });
    expect(h.save.areas['lagoon-key']).toMatchObject({ unlocked: true, restoredPercent: FULL });
  });

  it('plays dialogue from an interact event and completes talk objectives on dialogue/ended', () => {
    const h = createHarness();
    h.bus.emit({ type: 'interact', entityId: 'npc-ada', event: 'talk:ada-wake-up' });
    const lines = h.events.filter((e) => e.type === 'dialogue/line');
    expect(lines.length).toBeGreaterThan(0);
    h.bus.emit({ type: 'dialogue/ended', dialogueId: 'ada-wake-up' });
    expect(h.runtime.activeObjectives()[0]?.objectiveIndex).toBe(1);
    expect(h.events).toContainEqual({ type: 'quest/progress', questId: 'main-first-sync', objectiveIndex: 0 });
  });

  it('advances chapters, unlocks areas and applies rewards', () => {
    const h = createHarness();
    playthrough(h, { finalChoice: 'archive', includeSide: false, skip: (o) => o.kind === 'reach' && o.triggerId === 'ap-arrival' });
    expect(h.save.chapter).toBe(1);
    expect(h.save.areas['aquarium-plaza']?.unlocked).toBe(true);
    expect(h.save.wallpapers).toContain('halcyon-default');
    expect(h.save.quests['main-plaza-reboot']).toBe('active');
    expect(h.runtime.availableQuests().map((q) => q.id)).toContain('lk-water-filters');
  });

  it('resumes objective progress from a saved game', () => {
    const first = createHarness();
    first.bus.emit({ type: 'dialogue/ended', dialogueId: 'ada-wake-up' });
    first.runtime.dispose();
    const saved = structuredClone(first.save);
    const second = createHarness(saved);
    expect(second.runtime.activeObjectives()[0]?.objectiveIndex).toBe(1);
  });

  it('reaches Archive from a fresh save', () => {
    const h = createHarness();
    playthrough(h, { finalChoice: 'archive', includeSide: false });
    expect(h.save.ending).toBe('archive');
    expect(h.save.endingsSeen).toEqual(['archive']);
    expect(endingsOf(h.events)).toEqual(['archive']);
    expect(h.save.chapter).toBe(5);
  });

  it('reaches Update from a fresh save', () => {
    const h = createHarness();
    playthrough(h, { finalChoice: 'update', includeSide: false });
    expect(h.save.ending).toBe('update');
    expect(endingsOf(h.events)).toEqual(['update']);
    expect(h.events).toContainEqual({ type: 'dialogue/line', speaker: 'plain', text: 'Rollout complete. Average load time: zero point four seconds.' });
  });

  it('reaches Fork with every area at 100% and every fish, whatever the final choice', () => {
    (['archive', 'update'] as const).forEach((finalChoice) => {
      const h = createHarness();
      restoreAll(h, FULL);
      playthrough(h, { finalChoice, includeSide: true });
      expect(getStoryData().quests.every((q) => h.save.quests[q.id] === 'completed')).toBe(true);
      expect(h.save.ending).toBe('fork');
      expect(endingsOf(h.events)).toEqual(['fork']);
    });
  });

  it('never reaches Fork when one fish is missing', () => {
    const h = createHarness();
    restoreAll(h, FULL);
    playthrough(h, {
      finalChoice: 'archive',
      includeSide: true,
      skip: (o) => o.kind === 'collect' && o.itemId === MISSING_FISH,
    });
    expect(h.save.fish).not.toContain(MISSING_FISH);
    expect(h.save.ending).toBe('archive');
    expect(h.runtime.decideEnding()).toBe('archive');
  });

  it('never reaches Fork when one area is short of 100%', () => {
    const h = createHarness();
    restoreAll(h, FULL);
    playthrough(h, { finalChoice: 'update', includeSide: true });
    h.save.areas['media-district'] = { unlocked: true, restoredPercent: ALMOST_FULL, bestTimes: {}, bestDeliveries: {} };
    expect(h.runtime.decideEnding()).toBe('update');
  });

  it('decides nothing before the final choice', () => {
    const h = createHarness();
    expect(h.runtime.decideEnding()).toBeNull();
    h.bus.emit({ type: 'choice/made', choiceId: 'some-other-choice', option: 'yes' });
    expect(h.save.ending).toBeNull();
    expect(h.save.choices[FINAL_CHOICE_ID]).toBeUndefined();
  });

  it('records best times and deliveries in the current area', () => {
    const h = createHarness();
    h.bus.emit({ type: 'route/finished', routeId: 'lk-dune-loop', seconds: 40, beatGhost: false });
    h.bus.emit({ type: 'route/finished', routeId: 'lk-dune-loop', seconds: 35, beatGhost: false });
    h.bus.emit({ type: 'route/finished', routeId: 'lk-dune-loop', seconds: 50, beatGhost: false });
    h.bus.emit({ type: 'orb/delivered', deliveryId: 'lk-first-orb', seconds: 30 });
    expect(h.save.areas['lagoon-key']?.bestTimes['lk-dune-loop']).toBe(35);
    expect(h.save.areas['lagoon-key']?.bestDeliveries['lk-first-orb']).toBe(30);
  });

  it('has Pip comment on a Flattener strike', () => {
    const h = createHarness();
    h.bus.emit({ type: 'flattener/touched', flattenerId: 'f1', strike: 1 });
    const pipLines = getStoryData().pipLines.strike;
    const said = h.events.find((e) => e.type === 'dialogue/line' && e.speaker === 'pip');
    expect(said?.type === 'dialogue/line' && pipLines.includes(said.text)).toBe(true);
  });

  it('picks ambient and Pip lines deterministically per seed, without immediate repeats', () => {
    const sample = (): string[] => {
      const h = createHarness(createEmptySave(), SEED);
      return Array.from({ length: SAMPLE_COUNT }, (_, i) => {
        const situation = PIP_SITUATIONS[i % PIP_SITUATIONS.length] ?? 'idle';
        return `${h.runtime.pipLine(situation)}|${h.runtime.ambientLine('ap-citizens', i % 2 === 0) ?? ''}`;
      });
    };
    expect(sample()).toEqual(sample());
    const h = createHarness(createEmptySave(), SEED);
    const flat = Array.from({ length: SAMPLE_COUNT }, () => h.runtime.ambientLine('md-citizens', true));
    flat.slice(1).forEach((line, i) => expect(line).not.toBe(flat[i]));
    expect(getStoryData().ambient.find((a) => a.id === 'md-citizens')?.flat).toContain(flat[0]);
    expect(h.runtime.ambientLine('nope', false)).toBeNull();
  });
});
