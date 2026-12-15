import { describe, expect, it } from 'vitest';
import { AREA_IDS, EventBus, QuestSchema, createEmptySave, type GameEvent } from '../../../src/lib/contracts';
import { FINAL_CHOICE_ID, PIP_SITUATIONS, StoryRuntime, getStoryData } from '../../../src/lib/story';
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

  it('records best times and deliveries', () => {
    const h = createHarness();
    h.bus.emit({ type: 'route/finished', routeId: 'lk-dune-loop', seconds: 40, beatGhost: false });
    h.bus.emit({ type: 'route/finished', routeId: 'lk-dune-loop', seconds: 35, beatGhost: false });
    h.bus.emit({ type: 'route/finished', routeId: 'lk-dune-loop', seconds: 50, beatGhost: false });
    h.bus.emit({ type: 'orb/delivered', deliveryId: 'lk-first-orb', seconds: 30 });
    expect(h.save.areas['lagoon-key']?.bestTimes['lk-dune-loop']).toBe(35);
    expect(h.save.areas['lagoon-key']?.bestDeliveries['lk-first-orb']).toBe(30);
  });

  it('files best times under the route owner, not save.currentArea', () => {
    const h = createHarness();
    expect(h.save.currentArea).toBe('lagoon-key');
    h.bus.emit({ type: 'route/finished', routeId: 'ap-tank-ring', seconds: 20, beatGhost: null });
    h.bus.emit({ type: 'orb/delivered', deliveryId: 'md-breaking-news', seconds: 30 });
    h.bus.emit({ type: 'route/finished', routeId: 'sh-unlisted-route', seconds: 12, beatGhost: null });
    expect(h.save.areas['aquarium-plaza']?.bestTimes['ap-tank-ring']).toBe(20);
    expect(h.save.areas['media-district']?.bestDeliveries['md-breaking-news']).toBe(30);
    expect(h.save.areas['skyrail-heights']?.bestTimes['sh-unlisted-route']).toBe(12);
    expect(h.save.areas['lagoon-key']?.bestTimes).toEqual({});
  });

  it('keeps the hub fully restored even when the save says otherwise', () => {
    const save = createEmptySave();
    save.areas['lagoon-key'] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    const h = createHarness(save);
    expect(h.save.areas['lagoon-key']?.restoredPercent).toBe(FULL);
  });

  it('holds a dialogue with a choice open until choice/made, then ends it before the ending', () => {
    const h = createHarness();
    playthrough(h, {
      finalChoice: 'archive',
      includeSide: false,
      skip: (o) => (o.kind === 'talk' && o.dialogueId === 'final-council') || o.kind === 'choose',
    });
    expect(h.runtime.getDialogue('final-council')?.choice?.choiceId).toBe(FINAL_CHOICE_ID);
    const before = h.events.length;
    h.bus.emit({ type: 'interact', entityId: 'npc-council-ada', event: 'talk:final-council' });
    expect(h.runtime.playingDialogue()?.id).toBe('final-council');
    expect(h.events.slice(before).some((e) => e.type === 'dialogue/ended')).toBe(false);
    h.bus.emit({ type: 'choice/made', choiceId: FINAL_CHOICE_ID, option: 'archive' });
    const after = h.events.slice(before);
    const ended = after.findIndex((e) => e.type === 'dialogue/ended' && e.dialogueId === 'final-council');
    const reached = after.findIndex((e) => e.type === 'ending/reached');
    expect(ended).toBeGreaterThan(-1);
    expect(reached).toBeGreaterThan(ended);
    expect(endingsOf(h.events)).toEqual(['archive']);
    expect(h.save.quests['main-the-cloud']).toBe('completed');
  });

  it('never auto-ends a dialogue with a choice', () => {
    const bus = new EventBus((error) => {
      throw error;
    });
    const events: GameEvent[] = [];
    bus.onAny((e) => events.push(e));
    const runtime = new StoryRuntime(createEmptySave(), bus, { autoEndDialogue: true });
    runtime.startDialogue('final-council');
    expect(events.some((e) => e.type === 'dialogue/ended')).toBe(false);
    runtime.startDialogue('ada-hub-idle');
    expect(events).toContainEqual({ type: 'dialogue/ended', dialogueId: 'ada-hub-idle' });
  });

  it('ignores a replayed final choice once an ending is set', () => {
    const h = createHarness();
    playthrough(h, { finalChoice: 'archive', includeSide: false });
    h.bus.emit({ type: 'choice/made', choiceId: FINAL_CHOICE_ID, option: 'update' });
    expect(endingsOf(h.events)).toEqual(['archive']);
    expect(h.save.choices[FINAL_CHOICE_ID]).toBe('archive');
  });

  it('starts an offered quest from its NPC and plays its opening talk', () => {
    const h = createHarness();
    playthrough(h, { finalChoice: 'archive', includeSide: false, skip: (o) => o.kind === 'reach' && o.triggerId === 'ap-arrival' });
    h.bus.emit({ type: 'area/entered', area: 'aquarium-plaza' });
    playthrough(h, { finalChoice: 'archive', includeSide: false, skip: (o) => o.kind === 'reach' && o.triggerId === 'sh-arrival' });
    const npc = getStoryData().npcs.find((n) => n.offersQuestId === 'ap-trial-tank-ring');
    expect(npc?.entityId).toBe('npc-dash-plaza');
    expect(h.runtime.availableQuests().map((q) => q.id)).toContain('ap-trial-tank-ring');
    const before = h.events.length;
    h.bus.emit({ type: 'interact', entityId: 'npc-dash-plaza', event: 'quest:ap-trial-tank-ring' });
    expect(h.save.quests['ap-trial-tank-ring']).toBe('active');
    expect(h.runtime.playingDialogue()?.id).toBe('dash-race-chat-1');
    expect(h.events.slice(before).some((e) => e.type === 'dialogue/line' && e.speaker === 'dash')).toBe(true);
  });

  it('plays a talk trigger once, then only while it is the current objective', () => {
    const h = createHarness();
    const door = { type: 'trigger/entered', triggerId: 'lk-lighthouse-door', event: 'talk:ada-clarity-news' } as const;
    const linesSince = (from: number): number => h.events.slice(from).filter((e) => e.type === 'dialogue/line').length;
    let from = h.events.length;
    h.bus.emit(door);
    expect(linesSince(from)).toBeGreaterThan(0);
    from = h.events.length;
    h.bus.emit(door);
    expect(linesSince(from)).toBe(0);
    from = h.events.length;
    h.bus.emit({ type: 'interact', entityId: 'npc-ada-lamp-room', event: 'talk:ada-hub-idle' });
    h.bus.emit({ type: 'interact', entityId: 'npc-ada-lamp-room', event: 'talk:ada-hub-idle' });
    expect(linesSince(from)).toBeGreaterThan(0);
    h.bus.emit({ type: 'dialogue/ended', dialogueId: 'ada-wake-up' });
    h.bus.emit({ type: 'trigger/entered', triggerId: 'lk-dock-gate' });
    h.bus.emit({ type: 'orb/delivered', deliveryId: 'lk-first-orb', seconds: 30 });
    expect(h.runtime.activeObjectives()[0]?.objective).toMatchObject({ kind: 'talk', dialogueId: 'ada-clarity-news' });
    from = h.events.length;
    h.bus.emit(door);
    expect(linesSince(from)).toBeGreaterThan(0);
  });

  it('emits quest/progress once per objective and never after completion', () => {
    const data = getStoryData();
    const quest = QuestSchema.parse({
      id: 'solo-collect',
      kind: 'gadget',
      area: 'lagoon-key',
      title: 'Solo',
      summary: 'One collect.',
      skill: 'run',
      giver: 'pip',
      chapter: 0,
      objectives: [{ kind: 'collect', itemKind: 'gadget', itemId: 'confident-clock' }],
    });
    const bus = new EventBus((error) => {
      throw error;
    });
    const events: GameEvent[] = [];
    bus.onAny((e) => events.push(e));
    new StoryRuntime(createEmptySave(), bus, { data: { ...data, quests: [quest] } });
    bus.emit({ type: 'collectible/found', kind: 'gadget', itemId: 'confident-clock' });
    const mine = events.filter((e) => 'questId' in e && e.questId === 'solo-collect').map((e) => e.type);
    expect(mine).toEqual(['quest/started', 'quest/progress', 'quest/completed']);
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
    const crowd = (interleave: boolean): string[] => {
      const h = createHarness(createEmptySave(), SEED);
      return Array.from({ length: SAMPLE_COUNT }, () => {
        if (interleave) h.runtime.pipLine('idle');
        return h.runtime.ambientLine('ap-citizens', false) ?? '';
      });
    };
    expect(crowd(true)).toEqual(crowd(false));
    const h = createHarness(createEmptySave(), SEED);
    const flat = Array.from({ length: SAMPLE_COUNT }, () => h.runtime.ambientLine('md-citizens', true));
    flat.slice(1).forEach((line, i) => expect(line).not.toBe(flat[i]));
    expect(getStoryData().ambient.find((a) => a.id === 'md-citizens')?.flat).toContain(flat[0]);
    expect(h.runtime.ambientLine('nope', false)).toBeNull();
  });
});
