import { GHOST_STORE_NAME } from '../contracts';
import { MemoryGhostStore, type GhostStore } from '../game';
import { deserializeGhost, serializeGhost, type Ghost } from '../sim';
import { GHOST_DB } from './app.config';

/** Where serialised ghosts live. IndexedDB in the browser; tests pass a memory map. */
export interface GhostBackend {
  /** Every stored ghost, serialised. */
  loadAll(): Promise<readonly string[]>;
  put(routeId: string, text: string): Promise<void>;
}

/** Called when a background write or a stored ghost fails. Defaults to console.warn. */
export type GhostWarn = (message: string) => void;

/**
 * The player's best ghosts: read synchronously from memory inside a tick,
 * written through to the backend in the background. Call `hydrate` before the
 * session starts. Corrupt entries are skipped with a warning.
 */
export class PersistentGhostStore implements GhostStore {
  private readonly memory = new MemoryGhostStore();

  constructor(
    private readonly backend: GhostBackend | null,
    private readonly warn: GhostWarn = (message) => console.warn(message),
  ) {}

  /**
   * Load stored ghosts into memory. Resolves after `timeoutMs` at the latest,
   * so a blocked IndexedDB upgrade never blocks boot; ghosts that arrive later
   * still load, but never replace one put during play.
   */
  async hydrate(timeoutMs: number = GHOST_DB.hydrateTimeoutMs): Promise<number> {
    if (!this.backend) return 0;
    const load = this.load(this.backend);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<number>((resolve) => {
      timer = setTimeout(() => {
        this.warn(`[ghosts] stored ghosts not ready after ${timeoutMs} ms; starting without them`);
        resolve(0);
      }, timeoutMs);
    });
    try {
      return await Promise.race([load, timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  private async load(backend: GhostBackend): Promise<number> {
    let loaded = 0;
    try {
      for (const text of await backend.loadAll()) {
        try {
          const ghost = deserializeGhost(text);
          if (this.memory.get(ghost.routeId)) continue;
          this.memory.put(ghost);
          loaded++;
        } catch (error) {
          this.warn(`[ghosts] skipped a stored ghost: ${String(error)}`);
        }
      }
    } catch (error) {
      this.warn(`[ghosts] could not read stored ghosts: ${String(error)}`);
    }
    return loaded;
  }

  get(routeId: string): Ghost | null {
    return this.memory.get(routeId);
  }

  put(ghost: Ghost): void {
    this.memory.put(ghost);
    if (!this.backend) return;
    this.backend.put(ghost.routeId, serializeGhost(ghost)).catch((error: unknown) => {
      this.warn(`[ghosts] could not store ghost ${ghost.routeId}: ${String(error)}`);
    });
  }
}

const request = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });

/** IndexedDB backend, or null when IndexedDB is missing (private mode, old browsers). */
export function indexedDbGhostBackend(factory: IDBFactory | undefined = globalThis.indexedDB): GhostBackend | null {
  if (!factory) return null;
  let opened: Promise<IDBDatabase> | null = null;
  const open = (): Promise<IDBDatabase> => {
    opened ??= new Promise((resolve, reject) => {
      const req = factory.open(GHOST_DB.name, GHOST_DB.version);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(GHOST_STORE_NAME)) req.result.createObjectStore(GHOST_STORE_NAME);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
    });
    return opened;
  };
  return {
    async loadAll() {
      const db = await open();
      const values: unknown[] = await request(db.transaction(GHOST_STORE_NAME, 'readonly').objectStore(GHOST_STORE_NAME).getAll());
      return values.filter((v): v is string => typeof v === 'string');
    },
    async put(routeId, text) {
      const db = await open();
      await request(db.transaction(GHOST_STORE_NAME, 'readwrite').objectStore(GHOST_STORE_NAME).put(text, routeId));
    },
  };
}
