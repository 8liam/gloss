import type { AreaId, CharacterId, CollectibleKind, EndingId } from '../ids/ids.config';
import type { Vec3Tuple } from '../level/level.types';

/**
 * Every cross-module event. The sim emits; story, audio, UI and renderer
 * listen. Payloads are plain data so the headless sim can record and replay them.
 */
export type GameEvent =
  | { type: 'area/entered'; area: AreaId }
  | { type: 'area/exited'; area: AreaId; target: AreaId }
  | { type: 'area/restored'; area: AreaId; percent: number }
  | { type: 'player/jumped'; speed: number }
  | { type: 'player/landed'; speed: number; fallSpeed: number; clean: boolean }
  | { type: 'player/surf-start'; speed: number }
  | { type: 'player/surf-end'; speed: number }
  | { type: 'player/respawned'; checkpointId: string }
  | { type: 'gloss/changed'; meter: number }
  | { type: 'checkpoint/reached'; checkpointId: string }
  | { type: 'trigger/entered'; triggerId: string; event?: string }
  | { type: 'interact'; entityId: string; event: string }
  | { type: 'flattener/hunting'; flattenerId: string }
  | { type: 'flattener/lost'; flattenerId: string }
  | { type: 'flattener/touched'; flattenerId: string; strike: 1 | 2 }
  | { type: 'orb/picked-up'; deliveryId: string }
  | { type: 'orb/delivered'; deliveryId: string; seconds: number }
  | { type: 'route/started'; routeId: string; ghost: boolean }
  | { type: 'route/finished'; routeId: string; seconds: number; beatGhost: boolean | null }
  | { type: 'collectible/found'; kind: CollectibleKind; itemId: string }
  | { type: 'dialogue/line'; speaker: CharacterId; text: string }
  | { type: 'dialogue/ended'; dialogueId: string }
  | { type: 'quest/started'; questId: string }
  | { type: 'quest/progress'; questId: string; objectiveIndex: number }
  | { type: 'quest/completed'; questId: string }
  | { type: 'choice/made'; choiceId: string; option: string }
  | { type: 'ending/reached'; ending: EndingId }
  | { type: 'sound/play'; soundId: string; position?: Vec3Tuple }
  | { type: 'game/paused'; paused: boolean }
  | { type: 'settings/changed' };

export type GameEventType = GameEvent['type'];
export type GameEventOf<T extends GameEventType> = Extract<GameEvent, { type: T }>;
export type GameEventListener<T extends GameEventType> = (event: GameEventOf<T>) => void;
