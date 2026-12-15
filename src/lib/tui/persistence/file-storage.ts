import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { KeyValueStorage } from '../../persistence';
import { CONFIG_FOLDER, FILE_NAMES, HOME_CONFIG_ROOT } from './persistence.config';

/** `$XDG_CONFIG_HOME/gloss`, or `~/.config/gloss`. */
export function defaultConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  const xdg = env.XDG_CONFIG_HOME;
  const root = xdg && xdg.length > 0 ? xdg : join(homedir(), HOME_CONFIG_ROOT);
  return join(root, CONFIG_FOLDER);
}

function fileFor(dir: string, key: string): string {
  return join(dir, FILE_NAMES[key] ?? `${key.replace(/[^a-z0-9.-]/gi, '-')}.json`);
}

/**
 * KeyValueStorage backed by one JSON file per key. Writes are synchronous
 * (the session saves inside a tick) and atomic: a temp file, then a rename.
 * A missing or unreadable file reads as null; the stores fall back to defaults.
 */
export function createFileStorage(dir: string): KeyValueStorage {
  let made = false;
  const ensureDir = (): void => {
    if (made) return;
    mkdirSync(dir, { recursive: true });
    made = true;
  };
  return {
    getItem(key) {
      try {
        return readFileSync(fileFor(dir, key), 'utf8');
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      ensureDir();
      const file = fileFor(dir, key);
      const temp = `${file}.${process.pid}.tmp`;
      writeFileSync(temp, value, 'utf8');
      renameSync(temp, file);
    },
    removeItem(key) {
      rmSync(fileFor(dir, key), { force: true });
    },
  };
}
