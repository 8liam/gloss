import type { AreaId, EventBus, Level, SaveData, Vec3Tuple } from '../contracts';
import type { Ghost } from '../sim';
import type { AUTOSAVE_REASONS, SESSION_STATES } from './game.config';
import type { GhostStore } from './ghosts/ghost-store';

export type SessionState = (typeof SESSION_STATES)[number];
export type AutosaveReason = (typeof AUTOSAVE_REASONS)[number];

/** Where autosaves go. The browser writes to storage; tests record calls. No storage code lives in the session. */
export interface SaveSink {
  /** `data` is a detached copy: the sink may keep or serialise it. */
  save(data: SaveData, reason: AutosaveReason): void;
}

/** Parsed levels by area. The playthrough defaults to the level registry; tests inject fixtures. */
export interface LevelSource {
  has(area: AreaId): boolean;
  get(area: AreaId): Level;
}

/** Builds Dash's ghost for a route of a level, or null when none can be made. */
export type DashGhostSource = (level: Level, routeId: string) => Ghost | null;

/** Receives a warning, such as a Dash ghost that could not be generated. */
export type WarnLogger = (message: string) => void;

/** Generates Dash's ghost, reporting why through `warn` when it returns null. */
export type DashGhostGenerator = (level: Level, routeId: string, warn: WarnLogger) => Ghost | null;

export interface GameSessionOptions {
  readonly levels: LevelSource;
  /** Defaults to a fresh save. Mutated in place, like the story runtime does. */
  readonly save?: SaveData;
  /** Defaults to a bus that swallows listener errors (EventBus default). Tests pass a rethrowing one. */
  readonly bus?: EventBus;
  readonly sink?: SaveSink;
  /** The player's own route ghosts. Defaults to an in-memory store. */
  readonly ghostStore?: GhostStore;
  /** Dash's ghosts. Defaults to the shared autopilot-generated, cached source. */
  readonly dashGhosts?: DashGhostSource;
  /** Route ids raced against Dash in an area. Defaults to the story's level contract. */
  readonly ghostRoutes?: (area: AreaId) => readonly string[];
  /** Story rng seed for Pip and ambient lines. */
  readonly storySeed?: number;
}

/** Something the player can press interact on right now. */
export interface Interactable {
  readonly kind: 'npc' | 'interact';
  readonly entityId: string;
  /** The `interact` event a press emits: `talk:<id>`, `quest:<id>` or an interact entity's event. */
  readonly event: string;
  readonly position: Vec3Tuple;
  /** Horizontal distance from the player, units. */
  readonly distance: number;
}

export interface EnterAreaOptions {
  /** Start at `save.lastCheckpointId` instead of the spawn. */
  readonly resume?: boolean;
}
