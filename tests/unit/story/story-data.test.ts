import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AREA_IDS, SKILL_IDS } from '../../../src/lib/contracts';
import {
  AREA_ID_PREFIX,
  BANNED_REFERENCES,
  GENDERED_WORDS,
  WREN_BANNED_PRONOUNS,
  WREN_NAME,
  getStoryData,
  levelContract,
  parseStoryData,
  validateStoryData,
} from '../../../src/lib/story';

const MIN_QUESTS = 30;
const MAX_QUESTS = 40;
const DESIGN_DOC = new URL('../../../DESIGN.md', import.meta.url);

/** Every string anywhere in a value. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

const sentences = (text: string): string[] => text.split(/(?<=[.!?])\s+|\n+/);
const wordPattern = (words: readonly string[]): RegExp =>
  new RegExp(`(^|[^a-z'])(${words.map((w) => w.replace(/'/g, "'")).join('|')})(?![a-z])`, 'i');

describe('story data', () => {
  const data = getStoryData();
  const design = readFileSync(DESIGN_DOC, 'utf8');
  const allText = [...strings(data), design];

  it('parses every module and passes cross-reference checks', () => {
    expect(() => parseStoryData()).not.toThrow();
    expect(validateStoryData(data)).toEqual([]);
  });

  it(`has ${MIN_QUESTS} to ${MAX_QUESTS} quests, each with a skill, covering every skill`, () => {
    expect(data.quests.length).toBeGreaterThanOrEqual(MIN_QUESTS);
    expect(data.quests.length).toBeLessThanOrEqual(MAX_QUESTS);
    data.quests.forEach((q) => expect(SKILL_IDS).toContain(q.skill));
    expect(new Set(data.quests.map((q) => q.skill))).toEqual(new Set(SKILL_IDS));
  });

  it('has unique quest, dialogue, ambient and collectible ids', () => {
    const groups = [data.quests, data.dialogues, data.ambient, data.fish, data.gadgets, data.wallpapers];
    groups.forEach((group) => {
      const ids = group.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  it('references only known prerequisites', () => {
    const ids = new Set(data.quests.map((q) => q.id));
    data.quests.forEach((q) => q.prerequisites.forEach((p) => expect(ids.has(p), `${q.id} -> ${p}`).toBe(true)));
  });

  it('has a main quest for every area and trigger, delivery and route ids unique across areas', () => {
    AREA_IDS.forEach((area) => expect(data.quests.some((q) => q.kind === 'main' && q.area === area)).toBe(true));
    const contracts = AREA_IDS.map((area) => levelContract(area));
    const triggerIds = contracts.flatMap((c) => c.triggers.map((t) => t.triggerId));
    expect(new Set(triggerIds).size).toBe(triggerIds.length);
    const deliveryIds = contracts.flatMap((c) => c.deliveries.map((d) => d.deliveryId));
    expect(new Set(deliveryIds).size).toBe(deliveryIds.length);
  });

  it('prefixes every trigger, delivery and route id with its area', () => {
    AREA_IDS.forEach((area) => {
      const c = levelContract(area);
      const ids = [...c.triggers.map((t) => t.triggerId), ...c.deliveries.map((d) => d.deliveryId), ...c.routes.map((r) => r.routeId)];
      ids.forEach((id) => expect(id.startsWith(`${AREA_ID_PREFIX[area]}-`), `${area}: ${id}`).toBe(true));
    });
  });

  it('has a main quest in every chapter, and validation catches a missing one', () => {
    const maxChapter = Math.max(...data.quests.map((q) => q.chapter));
    for (let chapter = 0; chapter <= maxChapter; chapter++)
      expect(data.quests.some((q) => q.kind === 'main' && q.chapter === chapter), `chapter ${chapter}`).toBe(true);
    const gap = { ...data, quests: data.quests.filter((q) => !(q.kind === 'main' && q.chapter === 2)) };
    expect(validateStoryData(gap)).toContain('chapter 2 has no main quest');
  });

  it('places exactly one offering NPC for every side quest not given by Pip', () => {
    data.quests
      .filter((q) => q.kind !== 'main' && q.giver !== 'pip')
      .forEach((q) => {
        const offering = data.npcs.filter((n) => n.offersQuestId === q.id);
        expect(offering.length, q.id).toBe(1);
        expect(offering[0]).toMatchObject({ area: q.area, characterId: q.giver });
      });
  });

  it('gates every collectible quest behind a skill objective before the collect', () => {
    const gated = new Set(['fish-rescue', 'gadget', 'wallpaper']);
    data.quests
      .filter((q) => gated.has(q.kind))
      .forEach((q) => {
        const collect = q.objectives.findIndex((o) => o.kind === 'collect');
        const gate = q.objectives.findIndex((o) => o.kind === 'reach' || o.kind === 'finish-route');
        expect(gate, q.id).toBeGreaterThan(-1);
        expect(gate, q.id).toBeLessThan(collect);
      });
  });

  it('every fish is rescuable through a quest', () => {
    const collected = new Set(
      data.quests.flatMap((q) => q.objectives.flatMap((o) => (o.kind === 'collect' && o.itemKind === 'fish' ? [o.itemId] : []))),
    );
    data.fish.forEach((fish) => expect(collected.has(fish.id), fish.id).toBe(true));
  });

  it('never gives Wren a pronoun', () => {
    const banned = wordPattern(WREN_BANNED_PRONOUNS);
    const offenders = allText
      .flatMap(sentences)
      .filter((s) => new RegExp(`\\b${WREN_NAME}\\b`).test(s) && banned.test(s));
    expect(offenders).toEqual([]);
  });

  it('never gives Wren a gendered word to say', () => {
    const gendered = wordPattern(GENDERED_WORDS);
    const wrenLines = data.dialogues.flatMap((d) => d.lines.filter((l) => l.speaker === 'wren').map((l) => l.text));
    expect(wrenLines.length).toBeGreaterThan(0);
    expect(wrenLines.filter((line) => gendered.test(line))).toEqual([]);
  });

  it('keeps prose clean: no em dashes, ellipsis characters, curly quotes or real product names', () => {
    const typography = /[—…‘’“”]/;
    expect(allText.filter((t) => typography.test(t))).toEqual([]);
    BANNED_REFERENCES.forEach((name) => expect(allText.filter((t) => t.includes(name)), name).toEqual([]));
  });

  it('documents every level-contract id in DESIGN.md', () => {
    AREA_IDS.forEach((area) => {
      const c = levelContract(area);
      const ids = [
        ...c.triggers.map((t) => t.triggerId),
        ...c.deliveries.map((d) => d.deliveryId),
        ...c.routes.map((r) => r.routeId),
        ...c.fish,
        ...c.gadgets,
        ...c.wallpapers,
        ...c.npcs.map((n) => n.entityId),
        ...c.interactEvents,
      ];
      ids.forEach((id) => expect(design.includes(id), `${area}: ${id}`).toBe(true));
    });
    data.quests.forEach((q) => expect(design.includes(q.id), q.id).toBe(true));
  });
});
