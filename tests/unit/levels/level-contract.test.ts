import { describe, expect, it } from 'vitest';
import type { EntityOf, Level, LevelEntityType } from '../../../src/lib/contracts';
import { levelContract } from '../../../src/lib/story';
import { availableAreas, getLevel, getWalkthrough } from '../../../src/levels/registry';

/**
 * Every area level must provide the ids its story contract asks for
 * (DESIGN.md "Level contracts"). Runs for each level that exists.
 */
function entities<T extends LevelEntityType>(level: Level, type: T): EntityOf<T>[] {
  return level.entities.filter((e): e is EntityOf<T> => e.type === type);
}

const areas = availableAreas();

describe.runIf(areas.length > 0)('level contracts', () => {
  for (const area of areas) {
    describe(area, () => {
      const contract = levelContract(area);
      let level: Level;

      it('parses and has a fast-line route', () => {
        level = getLevel(area);
        expect(level.routes.some((r) => r.kind === 'fast-line')).toBe(true);
      });

      it('has a walkthrough whose legs use real splines and entities', () => {
        const walkthrough = getWalkthrough(area);
        expect(walkthrough, `walkthrough for ${area}`).toBeDefined();
        const splines = new Set(level.splines.map((s) => s.id));
        const entityIds = new Set(level.entities.map((e) => e.id));
        for (const leg of walkthrough?.legs ?? []) {
          expect(splines.has(leg.splineId), `leg ${leg.id} spline ${leg.splineId}`).toBe(true);
          for (const step of leg.then)
            if (step.kind === 'interact') expect(entityIds.has(step.entityId), `leg ${leg.id} entity ${step.entityId}`).toBe(true);
        }
      });

      it('carries every interact event on an interact entity, NPC or event trigger', () => {
        const npcEvents = new Set(contract.npcs.flatMap((n) => [n.dialogueId ? `talk:${n.dialogueId}` : '', n.offersQuestId ? `quest:${n.offersQuestId}` : '']));
        const levelEvents = new Set([
          ...entities(level, 'interact').map((e) => e.event),
          ...level.triggers.flatMap((t) => (t.event ? [t.event] : [])),
        ]);
        for (const event of contract.interactEvents)
          expect(npcEvents.has(event) || levelEvents.has(event), `event ${event}`).toBe(true);
      });

      it('has every contract trigger with the right event', () => {
        for (const t of contract.triggers) {
          const trigger = level.triggers.find((x) => x.id === t.triggerId);
          expect(trigger, `trigger ${t.triggerId}`).toBeDefined();
          if (t.event) {
            expect(trigger?.kind, `kind of ${t.triggerId}`).toBe('event');
            expect(trigger?.event, `event on ${t.triggerId}`).toBe(t.event);
          }
        }
      });

      it('has a pickup, dropoff and delivery route for every delivery', () => {
        for (const d of contract.deliveries) {
          expect(entities(level, 'orb-pickup').some((e) => e.deliveryId === d.deliveryId), `pickup ${d.deliveryId}`).toBe(true);
          expect(entities(level, 'orb-dropoff').some((e) => e.deliveryId === d.deliveryId), `dropoff ${d.deliveryId}`).toBe(true);
          expect(level.routes.some((r) => r.id === d.deliveryId && r.kind === 'delivery'), `route ${d.deliveryId}`).toBe(true);
        }
      });

      it('has every contract route', () => {
        for (const r of contract.routes) {
          const route = level.routes.find((x) => x.id === r.routeId);
          expect(route, `route ${r.routeId}`).toBeDefined();
          if (r.parSeconds !== null) expect(route?.parSeconds, `par ${r.routeId}`).toBe(r.parSeconds);
        }
      });

      it('places every collectible', () => {
        for (const id of contract.fish) expect(entities(level, 'fish').some((e) => e.fishId === id), `fish ${id}`).toBe(true);
        for (const id of contract.gadgets) expect(entities(level, 'gadget').some((e) => e.gadgetId === id), `gadget ${id}`).toBe(true);
        for (const id of contract.wallpapers)
          expect(entities(level, 'wallpaper').some((e) => e.wallpaperId === id), `wallpaper ${id}`).toBe(true);
      });

      it('places every NPC with matching character, dialogue and ambient ids', () => {
        for (const npc of contract.npcs) {
          const entity = entities(level, 'npc').find((e) => e.id === npc.entityId);
          expect(entity, `npc ${npc.entityId}`).toBeDefined();
          expect(entity?.characterId).toBe(npc.characterId);
          if (npc.dialogueId) expect(entity?.dialogueId, `dialogue on ${npc.entityId}`).toBe(npc.dialogueId);
          if (npc.ambientId) expect(entity?.ambientId, `ambient on ${npc.entityId}`).toBe(npc.ambientId);
        }
      });
    });
  }
});
