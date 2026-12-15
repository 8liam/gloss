export const SAVE_FORMAT_VERSION = 1;
export const SAVE_STORAGE_KEY = 'gloss.save.v1';
export const QUEST_STATUSES = ['locked', 'available', 'active', 'completed'] as const;
/** Ghost replays are stored outside the save (IndexedDB); the save keeps only their ids and times. */
export const GHOST_STORE_NAME = 'gloss-ghosts';
