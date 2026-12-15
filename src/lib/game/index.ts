/** Headless game glue. The playthrough driver lives in ./playthrough (it reads the level registry). */
export { GameSession } from './game-session';
export { MemoryGhostStore, type GhostStore } from './ghosts/ghost-store';
export { createDashGhostSource, generateDashGhost, sharedDashGhosts, stretchGhost } from './ghosts/dash-ghost';
export { DASH_GHOST } from './ghosts/ghosts.config';
export { AUTOSAVE_PRIORITY, AUTOSAVE_REASONS, DIALOGUE_BLOCKS_MOVEMENT, MAX_RESTORED_PERCENT, NPC_TALK, SESSION_STATES } from './game.config';
export type * from './game.types';
export { districtName, freeRoamSave, listDistricts, lockedExitHint, parseAreaArg, unlockQuestTitle, type AreaArg, type District } from './districts';
export { AREA_FLAG, DISTRICT_BLURBS, DISTRICT_ORDER, DISTRICT_TEXT } from './districts.config';
export { areaExits, bearingTo, exitWaypoint, nearestExit, objectiveWaypoint, type AreaExit, type Bearing, type MutableBearing, type Waypoint } from './waypoint';
export { COMPASS_ARROWS, UNITS_PER_METRE, WAYPOINT_TEXT } from './waypoint.config';
