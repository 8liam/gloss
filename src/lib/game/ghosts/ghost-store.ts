import type { Ghost } from '../../sim';

/**
 * The player's own route ghosts, by route id. Synchronous on purpose: the
 * session reads it inside a tick. The browser implementation loads every
 * ghost from IndexedDB (GHOST_STORE_NAME) into memory before the session
 * starts, then writes through in the background.
 */
export interface GhostStore {
  get(routeId: string): Ghost | null;
  put(ghost: Ghost): void;
}

/** In-memory store. The default, and what headless runs use. */
export class MemoryGhostStore implements GhostStore {
  private readonly ghosts = new Map<string, Ghost>();

  get(routeId: string): Ghost | null {
    return this.ghosts.get(routeId) ?? null;
  }

  put(ghost: Ghost): void {
    this.ghosts.set(ghost.routeId, ghost);
  }
}
