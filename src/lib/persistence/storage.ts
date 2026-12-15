import type { KeyValueStorage } from './persistence.types';

/** In-memory storage for Node, tests and browsers that block localStorage. */
export function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/**
 * localStorage in a browser, memory elsewhere. Accessing localStorage can
 * throw (privacy modes, sandboxed frames), so the probe is wrapped.
 */
export function getDefaultStorage(): KeyValueStorage {
  try {
    const candidate: unknown = Reflect.get(globalThis, 'localStorage');
    if (isKeyValueStorage(candidate)) return candidate;
  } catch {
    // Fall through to memory.
  }
  return createMemoryStorage();
}

function isKeyValueStorage(value: unknown): value is KeyValueStorage {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof Reflect.get(value, 'getItem') === 'function' &&
    typeof Reflect.get(value, 'setItem') === 'function' &&
    typeof Reflect.get(value, 'removeItem') === 'function'
  );
}

/** Read and JSON-parse a key. Missing, unreadable or corrupt data returns undefined. */
export function readJson(storage: KeyValueStorage, key: string): unknown {
  try {
    const text = storage.getItem(key);
    return text === null ? undefined : (JSON.parse(text) as unknown);
  } catch {
    return undefined;
  }
}

/** Write JSON. Returns false when storage refuses (quota, privacy mode). */
export function writeJson(storage: KeyValueStorage, key: string, value: unknown): boolean {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Tiny listener set shared by the stores. */
export function createEmitter<T>(): { emit(value: T): void; add(listener: (value: T) => void): () => void } {
  const listeners = new Set<(value: T) => void>();
  return {
    emit: (value) => listeners.forEach((listener) => listener(value)),
    add: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
