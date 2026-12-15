import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { availableAreas, getLevel } from '../../../src/levels/registry';
import { staticAreas, staticLevels } from '../../../src/levels/static-registry';
import { createFileStorage, defaultConfigDir } from '../../../src/lib/tui/persistence/file-storage';
import { TERMINAL_PREFS_DEFAULTS } from '../../../src/lib/tui/persistence/persistence.config';
import { createTerminalStores } from '../../../src/lib/tui/persistence/stores';

const dirs: string[] = [];
const tempDir = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'gloss-tui-'));
  dirs.push(dir);
  return dir;
};

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('terminal level registry', () => {
  it('lists the same areas as the browser registry', () => {
    expect([...staticAreas()].sort()).toEqual([...availableAreas()].sort());
  });

  it('serves the same parsed levels', () => {
    for (const area of availableAreas()) expect(staticLevels.get(area)).toEqual(getLevel(area));
  });
});

describe('terminal persistence', () => {
  it('uses XDG_CONFIG_HOME when set, else ~/.config', () => {
    expect(defaultConfigDir({ XDG_CONFIG_HOME: '/tmp/xdg' })).toBe(join('/tmp/xdg', 'gloss'));
    expect(defaultConfigDir({ XDG_CONFIG_HOME: '' })).toMatch(/\.config[\\/]gloss$/);
  });

  it('round-trips settings and terminal prefs through JSON files', () => {
    const dir = tempDir();
    const first = createTerminalStores(createFileStorage(dir));
    first.settings.update('graphics', { fov: 100 });
    first.prefs.update({ turnRate: 210, bell: true });

    const settingsFile = JSON.parse(readFileSync(join(dir, 'settings.json'), 'utf8')) as unknown;
    expect(settingsFile).toMatchObject({ graphics: { fov: 100 } });

    const second = createTerminalStores(createFileStorage(dir));
    expect(second.settings.get().graphics.fov).toBe(100);
    expect(second.prefs.get()).toMatchObject({ turnRate: 210, bell: true });
  });

  it('falls back to defaults on corrupt or out-of-range files', () => {
    const dir = tempDir();
    writeFileSync(join(dir, 'terminal.json'), '{"turnRate": 99999, "bell": "yes"');
    writeFileSync(join(dir, 'save.json'), 'not json');
    const stores = createTerminalStores(createFileStorage(dir));
    expect(stores.prefs.get()).toMatchObject(TERMINAL_PREFS_DEFAULTS);
    expect(stores.save.get().playtimeSeconds).toBe(0);
  });
});
