import { GHOST_STORE_NAME } from '../../contracts';
import type { GhostStore } from '../../game';
import type { KeyValueStorage } from '../../persistence';
import { deserializeGhost, serializeGhost, type Ghost } from '../../sim';
import { StoredGhostsSchema } from './terminal-prefs.schema';

function readAll(storage: KeyValueStorage): Record<string, string> {
  try {
    const text = storage.getItem(GHOST_STORE_NAME);
    return text === null ? {} : StoredGhostsSchema.parse(JSON.parse(text));
  } catch {
    return {};
  }
}

/**
 * The player's best ghosts in one JSON file. Loaded into memory at start
 * (the session reads ghosts inside a tick), written through on every put.
 * A ghost that fails to decode is skipped.
 */
export function createGhostFileStore(storage: KeyValueStorage): GhostStore {
  const encoded = new Map<string, string>();
  const ghosts = new Map<string, Ghost>();
  for (const [routeId, text] of Object.entries(readAll(storage))) {
    try {
      ghosts.set(routeId, deserializeGhost(text));
      encoded.set(routeId, text);
    } catch {
      // Skip a ghost that no longer decodes; the next best run replaces it.
    }
  }
  return {
    get: (routeId) => ghosts.get(routeId) ?? null,
    put(ghost) {
      ghosts.set(ghost.routeId, ghost);
      encoded.set(ghost.routeId, serializeGhost(ghost));
      try {
        storage.setItem(GHOST_STORE_NAME, JSON.stringify(Object.fromEntries(encoded)));
      } catch {
        // A full disk loses the ghost file, never the run.
      }
    },
  };
}
