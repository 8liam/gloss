import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import type { KeyValueStorage } from '../../persistence';
import { CONFIG_FOLDER, CORRUPT_SUFFIX, FILE_NAMES, HOME_CONFIG_ROOT } from './persistence.config';

/** `$XDG_CONFIG_HOME/gloss`, or `~/.config/gloss`. A relative XDG_CONFIG_HOME is ignored, as the XDG spec says. */
export function defaultConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  const xdg = env.XDG_CONFIG_HOME;
  const root = xdg && isAbsolute(xdg) ? xdg : join(homedir(), HOME_CONFIG_ROOT);
  return join(root, CONFIG_FOLDER);
}

function fileFor(dir: string, key: string): string {
  return join(dir, FILE_NAMES[key] ?? `${key.replace(/[^a-z0-9.-]/gi, '-')}.json`);
}

export interface FileStorageOptions {
  /** Called with a failed write or delete. Storage never throws: a read-only or full disk must not crash a sim tick. */
  readonly onError?: (error: unknown) => void;
}

/**
 * KeyValueStorage backed by one JSON file per key. Writes are synchronous
 * (the session saves inside a tick) and atomic: a temp file, then a rename.
 * A missing or unreadable file reads as null; the stores fall back to defaults.
 * A file that is not JSON is moved to `<name>.corrupt` first, so the next
 * save does not overwrite what the player might want back.
 */
export function createFileStorage(dir: string, options: FileStorageOptions = {}): KeyValueStorage {
  let made = false;
  const fail = (error: unknown): void => options.onError?.(error);
  const ensureDir = (): void => {
    if (made) return;
    mkdirSync(dir, { recursive: true });
    made = true;
  };
  const setAside = (file: string): void => {
    try {
      renameSync(file, `${file}${CORRUPT_SUFFIX}`);
    } catch (error) {
      fail(error);
    }
  };
  return {
    getItem(key) {
      const file = fileFor(dir, key);
      let text: string;
      try {
        text = readFileSync(file, 'utf8');
      } catch {
        return null;
      }
      try {
        JSON.parse(text);
      } catch {
        setAside(file);
        return null;
      }
      return text;
    },
    setItem(key, value) {
      const file = fileFor(dir, key);
      const temp = `${file}.${String(process.pid)}.tmp`;
      try {
        ensureDir();
        writeFileSync(temp, value, 'utf8');
        renameSync(temp, file);
      } catch (error) {
        try {
          rmSync(temp, { force: true });
        } catch {
          // The temp file stays; the write error below is the one to report.
        }
        fail(error);
      }
    },
    removeItem(key) {
      try {
        rmSync(fileFor(dir, key), { force: true });
      } catch (error) {
        fail(error);
      }
    },
  };
}
