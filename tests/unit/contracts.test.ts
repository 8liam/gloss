import { describe, expect, it } from 'vitest';
import {
  createDefaultSettings,
  createEmptySave,
  EventBus,
  LevelSchema,
  MOVEMENT_SETTINGS,
  parseSave,
  parseSettings,
  PHYSICS_DT,
  SaveSchema,
  SettingsSchema,
  toMetres,
  type GameEvent,
  type LevelInput,
} from '../../src/lib/contracts';

const minimalLevel: LevelInput = {
  formatVersion: 1,
  id: 'lagoon-key',
  name: 'Lagoon Key',
  sky: 'noon-bay',
  brushes: [
    { kind: 'aabb', min: [-512, -16, -512], max: [512, 0, 512], material: 'sand' },
    { kind: 'obb', center: [0, 64, 256], halfExtents: [128, 8, 256], rotation: [0, 0, 60], material: 'glass', tags: ['surf'] },
  ],
  entities: [{ type: 'spawn', id: 'start', position: [0, 8, 0], yaw: 0 }],
  splines: [{ id: 'fast', points: [[0, 8, 0], [0, 8, 400]] }],
  routes: [{ id: 'speedrun', kind: 'fast-line', splineId: 'fast', parSeconds: 10 }],
  glossField: { resolution: 64, boundsMin: [-512, -512], boundsMax: [512, 512], initial: 'glossy' },
  killPlaneY: -512,
};

describe('contracts', () => {
  it('parses a minimal level and applies defaults', () => {
    const level = LevelSchema.parse(minimalLevel);
    expect(level.ladders).toEqual([]);
    expect(level.brushes[0]?.solid).toBe(true);
  });

  it('rejects a level with an unknown area id', () => {
    expect(LevelSchema.safeParse({ ...minimalLevel, id: 'nowhere' }).success).toBe(false);
  });

  it('rejects dangling references and duplicate ids', () => {
    const bad: LevelInput = {
      ...minimalLevel,
      entities: [
        ...minimalLevel.entities,
        { type: 'flattener', id: 'f1', position: [0, 0, 0], splineId: 'missing', speed: 100, aggroRadius: 300 },
        { type: 'flattener', id: 'f1', position: [0, 0, 0], splineId: 'fast', speed: 100, aggroRadius: 300 },
      ],
    };
    const result = LevelSchema.safeParse(bad);
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.message)).toEqual(
      expect.arrayContaining(['duplicate entity id "f1"', 'unknown spline "missing"']),
    );
  });

  it('round-trips an empty save', () => {
    const save = createEmptySave();
    expect(SaveSchema.parse(JSON.parse(JSON.stringify(save)))).toEqual(save);
    expect(save.ending).toBeNull();
  });

  it('salvages a save with one corrupt field', () => {
    const save = parseSave({ formatVersion: 1, fish: 'not-an-array', chapter: 3 });
    expect(save?.fish).toEqual([]);
    expect(save?.chapter).toBe(3);
  });

  it('builds independent default settings', () => {
    const a = createDefaultSettings();
    a.input.keybinds.jump = 'KeyX';
    expect(createDefaultSettings().input.keybinds.jump).toBe('Space');
  });

  it('merges partial keybinds and resets an invalid section only', () => {
    const settings = parseSettings({
      formatVersion: 1,
      input: { keybinds: { jump: 'KeyJ' } },
      graphics: { fov: 500 },
      audio: { master: 0.2 },
    });
    expect(settings.input.keybinds.jump).toBe('KeyJ');
    expect(settings.input.keybinds.forward).toBe('KeyW');
    expect(settings.graphics.fov).toBe(SettingsSchema.parse({ formatVersion: 1 }).graphics.fov);
    expect(settings.audio.master).toBe(0.2);
  });

  it('locks physics at 64 Hz with the speed clamp off', () => {
    expect(PHYSICS_DT).toBeCloseTo(1 / 64);
    expect(MOVEMENT_SETTINGS.bhopSpeedClamp).toBe(false);
    expect(MOVEMENT_SETTINGS.autobhop).toBe(true);
  });

  it('delivers typed events only to matching listeners', () => {
    const bus = new EventBus();
    const seen: GameEvent[] = [];
    bus.on('player/landed', (event) => seen.push(event));
    bus.emit({ type: 'player/landed', speed: 300, fallSpeed: 200, clean: true });
    bus.emit({ type: 'gloss/changed', meter: 0.5 });
    expect(seen).toHaveLength(1);
  });

  it('converts Source units to metres', () => {
    expect(toMetres(39.37)).toBeCloseTo(1);
  });
});
