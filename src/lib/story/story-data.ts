import { z } from 'zod';
import {
  AmbientSetSchema,
  DialogueSchema,
  EndingRuleSchema,
  QuestSchema,
  type AmbientSet,
  type Dialogue,
  type EndingRule,
  type Quest,
} from '../contracts';
import { AMBIENT_DATA } from './data/ambient.data';
import { BOOT_DATA } from './data/boot.data';
import { FISH_DATA, GADGET_DATA, WALLPAPER_DATA } from './data/collectibles.data';
import { DIALOGUE_DATA } from './data/dialogue.data';
import { ENDING_PRESENTATION_DATA, ENDING_RULE_DATA } from './data/endings.data';
import { PIP_LINES_DATA } from './data/pip-lines.data';
import { DIALOGUE_TRIGGER_DATA, NPC_DATA } from './data/placements.data';
import { QUEST_DATA } from './data/quests.data';
import {
  BootStringsSchema,
  CollectibleEntrySchema,
  DialogueTriggerSchema,
  EndingPresentationSchema,
  NpcPlacementSchema,
  PipLinesSchema,
  type BootStrings,
  type CollectibleEntry,
  type DialogueTrigger,
  type EndingPresentation,
  type NpcPlacement,
  type PipLines,
} from './story-data.schema';

/** All story data, parsed and validated. */
export interface StoryData {
  quests: readonly Quest[];
  dialogues: readonly Dialogue[];
  ambient: readonly AmbientSet[];
  endingRules: readonly EndingRule[];
  endings: readonly EndingPresentation[];
  fish: readonly CollectibleEntry[];
  gadgets: readonly CollectibleEntry[];
  wallpapers: readonly CollectibleEntry[];
  pipLines: PipLines;
  boot: BootStrings;
  npcs: readonly NpcPlacement[];
  dialogueTriggers: readonly DialogueTrigger[];
}

/** Raised when story data is internally inconsistent. Lists every problem found. */
export class StoryDataError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`Invalid story data:\n${problems.join('\n')}`);
    this.name = 'StoryDataError';
  }
}

function duplicates(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  ids.forEach((id) => (seen.has(id) ? dupes.add(id) : seen.add(id)));
  return [...dupes];
}

/** Cross-reference checks the per-item schemas cannot do. Returns a list of problems. */
export function validateStoryData(data: StoryData): string[] {
  const problems: string[] = [];
  const check = (label: string, ids: readonly string[]): void => {
    duplicates(ids).forEach((id) => problems.push(`duplicate ${label} id "${id}"`));
  };
  check('quest', data.quests.map((q) => q.id));
  check('dialogue', data.dialogues.map((d) => d.id));
  check('ambient', data.ambient.map((a) => a.id));
  check('fish', data.fish.map((f) => f.id));
  check('gadget', data.gadgets.map((g) => g.id));
  check('wallpaper', data.wallpapers.map((w) => w.id));
  check('npc entity', data.npcs.map((n) => n.entityId));
  check('ending rule', data.endingRules.map((r) => r.ending));

  const questIds = new Set(data.quests.map((q) => q.id));
  const dialogueById = new Map(data.dialogues.map((d) => [d.id, d]));
  const ambientIds = new Set(data.ambient.map((a) => a.id));
  const registry = {
    fish: new Set(data.fish.map((f) => f.id)),
    gadget: new Set(data.gadgets.map((g) => g.id)),
    wallpaper: new Set(data.wallpapers.map((w) => w.id)),
  } as const;
  const choiceOptions = new Map<string, Set<string>>();
  data.dialogues.forEach((d) => {
    if (d.choice) choiceOptions.set(d.choice.choiceId, new Set(d.choice.options.map((o) => o.value)));
  });

  data.quests.forEach((quest) => {
    quest.prerequisites.forEach((p) => {
      if (!questIds.has(p)) problems.push(`quest "${quest.id}" needs unknown prerequisite "${p}"`);
    });
    quest.objectives.forEach((objective, i) => {
      const where = `quest "${quest.id}" objective ${i}`;
      if (objective.kind === 'talk' && !dialogueById.has(objective.dialogueId))
        problems.push(`${where}: unknown dialogue "${objective.dialogueId}"`);
      if (objective.kind === 'collect' && !registry[objective.itemKind].has(objective.itemId))
        problems.push(`${where}: unknown ${objective.itemKind} "${objective.itemId}"`);
      if (objective.kind === 'choose' && !choiceOptions.has(objective.choiceId))
        problems.push(`${where}: no dialogue offers choice "${objective.choiceId}"`);
    });
    const rewardChecks = [
      ['fish', quest.rewards.fish],
      ['gadget', quest.rewards.gadgets],
      ['wallpaper', quest.rewards.wallpapers],
    ] as const;
    rewardChecks.forEach(([kind, ids]) =>
      ids.forEach((id) => {
        if (!registry[kind].has(id)) problems.push(`quest "${quest.id}" rewards unknown ${kind} "${id}"`);
      }),
    );
  });

  // Prerequisite cycles: depth-first with a visiting set.
  const byId = new Map(data.quests.map((q) => [q.id, q]));
  const done = new Set<string>();
  const visiting = new Set<string>();
  const visit = (id: string): void => {
    if (done.has(id)) return;
    if (visiting.has(id)) {
      problems.push(`prerequisite cycle through "${id}"`);
      return;
    }
    visiting.add(id);
    byId.get(id)?.prerequisites.forEach(visit);
    visiting.delete(id);
    done.add(id);
  };
  data.quests.forEach((q) => visit(q.id));

  data.endingRules.forEach((rule) => {
    if (rule.choice && !choiceOptions.get(rule.choice.choiceId)?.has(rule.choice.choiceValue))
      problems.push(`ending "${rule.ending}" needs choice value "${rule.choice.choiceValue}" that no dialogue offers`);
    rule.requiresFishIds.forEach((id) => {
      if (!registry.fish.has(id)) problems.push(`ending "${rule.ending}" needs unknown fish "${id}"`);
    });
  });

  const maxChapter = Math.max(...data.quests.map((q) => q.chapter));
  for (let chapter = 0; chapter <= maxChapter; chapter++) {
    if (!data.quests.some((q) => q.kind === 'main' && q.chapter === chapter)) problems.push(`chapter ${chapter} has no main quest`);
  }

  data.npcs.forEach((npc) => {
    if (npc.offersQuestId) {
      const offered = byId.get(npc.offersQuestId);
      if (!offered) problems.push(`npc "${npc.entityId}" offers unknown quest "${npc.offersQuestId}"`);
      else if (offered.kind === 'main') problems.push(`npc "${npc.entityId}" offers main quest "${offered.id}"`);
      else if (offered.area !== npc.area || offered.giver !== npc.characterId)
        problems.push(`npc "${npc.entityId}" offers "${offered.id}" but is not its giver in its area`);
    }
    if (npc.dialogueId && !dialogueById.has(npc.dialogueId))
      problems.push(`npc "${npc.entityId}" uses unknown dialogue "${npc.dialogueId}"`);
    if (npc.ambientId && !ambientIds.has(npc.ambientId))
      problems.push(`npc "${npc.entityId}" uses unknown ambient set "${npc.ambientId}"`);
  });
  data.dialogueTriggers.forEach((t) => {
    if (!dialogueById.has(t.dialogueId)) problems.push(`trigger "${t.triggerId}" uses unknown dialogue "${t.dialogueId}"`);
  });

  return problems;
}

/** Parse every data module through its schema and cross-check references. Throws StoryDataError on any problem. */
export function parseStoryData(): StoryData {
  const data: StoryData = {
    quests: z.array(QuestSchema).parse(QUEST_DATA),
    dialogues: z.array(DialogueSchema).parse(DIALOGUE_DATA),
    ambient: z.array(AmbientSetSchema).parse(AMBIENT_DATA),
    endingRules: z.array(EndingRuleSchema).parse(ENDING_RULE_DATA),
    endings: z.array(EndingPresentationSchema).parse(ENDING_PRESENTATION_DATA),
    fish: z.array(CollectibleEntrySchema).parse(FISH_DATA),
    gadgets: z.array(CollectibleEntrySchema).parse(GADGET_DATA),
    wallpapers: z.array(CollectibleEntrySchema).parse(WALLPAPER_DATA),
    pipLines: PipLinesSchema.parse(PIP_LINES_DATA),
    boot: BootStringsSchema.parse(BOOT_DATA),
    npcs: z.array(NpcPlacementSchema).parse(NPC_DATA),
    dialogueTriggers: z.array(DialogueTriggerSchema).parse(DIALOGUE_TRIGGER_DATA),
  };
  const problems = validateStoryData(data);
  if (problems.length > 0) throw new StoryDataError(problems);
  return data;
}

let cached: StoryData | null = null;

/** Parsed story data, parsed once per process. */
export function getStoryData(): StoryData {
  cached ??= parseStoryData();
  return cached;
}
