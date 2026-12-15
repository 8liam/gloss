/** Headless game glue. The playthrough driver lives in ./playthrough (it reads the level registry). */
export { GameSession } from './game-session';
export { MemoryGhostStore, type GhostStore } from './ghosts/ghost-store';
export { createDashGhostSource, generateDashGhost, sharedDashGhosts, stretchGhost } from './ghosts/dash-ghost';
export { DASH_GHOST } from './ghosts/ghosts.config';
export { AUTOSAVE_PRIORITY, AUTOSAVE_REASONS, DIALOGUE_BLOCKS_MOVEMENT, MAX_RESTORED_PERCENT, NPC_TALK, SESSION_STATES } from './game.config';
export type * from './game.types';
