// Writes text and ANSI snapshots of the terminal front end to docs/qa/terminal/.
// Run: npx tsx scripts/terminal-qa.ts. View a frame with `cat docs/qa/terminal/<name>.ans`
// in a truecolor terminal at least 160 columns wide.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Color, createTestApp } from 'tui';
import { staticLevels } from '../src/levels/static-registry';
import { type AreaId, createEmptySave } from '../src/lib/contracts';
import { createMemoryStorage } from '../src/lib/persistence';
import { createTerminalStores } from '../src/lib/tui/persistence/stores';
import { DISTRICT_ORDER } from '../src/lib/game';
import { createGlossApp } from '../src/tui/app/app.component';
import { bootSeconds } from '../src/tui/boot/boot.component';

const OUT_DIR = 'docs/qa/terminal';
const COLUMNS = 160;
const ROWS = 48;
const FRAME_MS = 16;
const SETTLE_MS = 600;
const ESC = '\x1b[';

type TestApp = ReturnType<typeof createTestApp>;

function sgrColor(color: Color, background: boolean): string {
  if (color === 'default') return background ? '49' : '39';
  if (typeof color === 'number') return `${background ? '48' : '38'};5;${String(color)}`;
  const hex = Number.parseInt(color.slice(1), 16);
  return `${background ? '48' : '38'};2;${String((hex >> 16) & 255)};${String((hex >> 8) & 255)};${String(hex & 255)}`;
}

function ansi(app: TestApp): string {
  const lines: string[] = [];
  for (let y = 0; y < ROWS; y++) {
    let line = '';
    let last = '';
    for (let x = 0; x < COLUMNS; x++) {
      const cell = app.cell(x, y);
      if (cell.text === '') continue;
      const sgr = [sgrColor(cell.fg, false), sgrColor(cell.bg, true), cell.bold ? '1' : '22'].join(';');
      if (sgr !== last) line += `${ESC}${sgr}m`;
      last = sgr;
      line += cell.text;
    }
    lines.push(`${line}${ESC}0m`);
  }
  return `${lines.join('\n')}\n`;
}

function snap(app: TestApp, name: string): void {
  writeFileSync(join(OUT_DIR, `${name}.txt`), `${app.screen().join('\n')}\n`);
  writeFileSync(join(OUT_DIR, `${name}.ans`), ansi(app));
  console.log(`wrote ${name}`);
}

function run(app: TestApp, ms: number): void {
  for (let t = 0; t < ms; t += FRAME_MS) app.advance(FRAME_MS);
}

function start(area: AreaId | null, startArea?: AreaId) {
  const stores = createTerminalStores(createMemoryStorage());
  if (area !== null) {
    const save = createEmptySave();
    save.bootSeen = true;
    save.playtimeSeconds = 1;
    save.currentArea = area;
    save.areas[area] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
    stores.save.update(() => save);
  }
  const gloss = createGlossApp({ stores, levels: staticLevels, dashGhosts: () => null, onQuit: () => undefined, ...(startArea ? { startArea } : {}) });
  const app = createTestApp({ ...gloss.options, columns: COLUMNS, rows: ROWS });
  return { gloss, app };
}

mkdirSync(OUT_DIR, { recursive: true });

// First run: boot, consent, title, then lagoon-key.
{
  const { gloss, app } = start(null);
  app.advance(1);
  run(app, bootSeconds() * 500);
  snap(app, '01-boot');
  run(app, bootSeconds() * 500 + FRAME_MS);
  snap(app, '02-consent');
  app.press('enter');
  run(app, SETTLE_MS);
  snap(app, '03-title');
  app.press('enter');
  run(app, SETTLE_MS);
  snap(app, '04-lagoon-key-spawn');

  // Turn to face Ada, walk until the talk prompt shows, open the dialogue.
  const sim = gloss.runtime.sim;
  const ada = sim?.level.entities.find((entity) => entity.id === 'npc-ada');
  const player = gloss.runtime.snapshot()?.player.position;
  if (ada && player) {
    const dx = ada.position[0] - player[0];
    const dz = ada.position[2] - player[2];
    gloss.runtime.input.sync((Math.atan2(-dx, -dz) * 180) / Math.PI, -5);
    for (let i = 0; i < 400 && gloss.runtime.session.nearbyInteractable()?.entityId !== 'npc-ada'; i++) {
      app.input('\x1b[119;1:1u');
      app.advance(FRAME_MS);
    }
    app.input('\x1b[119;1:3u');
    run(app, 200);
    snap(app, '05-talk-prompt');
    app.press('e');
    run(app, 200);
    snap(app, '06-dialogue');
    for (let i = 0; i < 12 && gloss.runtime.dialogue() !== null; i++) {
      app.press('enter');
      run(app, 100);
    }
  }

  app.press('escape');
  run(app, 100);
  snap(app, '07-pause');
  app.press('down');
  app.press('enter');
  run(app, 100);
  snap(app, '08-settings');
}

// Other areas through Continue.
for (const [index, area] of (['media-district', 'aquarium-plaza'] as const).entries()) {
  const { gloss, app } = start(area);
  app.advance(1);
  app.press('x');
  run(app, 100);
  app.press('enter');
  run(app, SETTLE_MS);
  snap(app, `${String(10 + index)}-${area}`);

  // Face the middle of the area's first flat region: grey, outlined, not yet repainted.
  const region = gloss.runtime.sim?.level.glossField.flatRegions[0];
  const player = gloss.runtime.snapshot()?.player.position;
  if (region && player) {
    const dx = (region.min[0] + region.max[0]) / 2 - player[0];
    const dz = (region.min[1] + region.max[1]) / 2 - player[2];
    gloss.runtime.input.sync((Math.atan2(-dx, -dz) * 180) / Math.PI, -10);
    run(app, SETTLE_MS);
    snap(app, `${String(10 + index)}-${area}-flat`);
  }
}

// Districts: the menu, then every area in free roam with its title card up, then the hub facing the pier gates.
{
  const { app } = start('lagoon-key');
  app.advance(1);
  app.press('x');
  run(app, 100);
  app.press('down');
  app.press('down');
  app.press('enter');
  run(app, 100);
  snap(app, '20-districts');
}
for (const [index, area] of DISTRICT_ORDER.entries()) {
  const { app } = start(null, area);
  run(app, SETTLE_MS);
  snap(app, `${String(21 + index)}-free-roam-${area}`);
}
{
  const { gloss, app } = start('lagoon-key');
  app.advance(1);
  app.press('x');
  run(app, 100);
  app.press('enter');
  run(app, SETTLE_MS);
  const player = gloss.runtime.snapshot()?.player.position;
  const exit = gloss.runtime.sim?.level.triggers.find((t) => t.id === 'exit-skyrail-heights');
  if (player && exit) {
    const dx = (exit.min[0] + exit.max[0]) / 2 - player[0];
    const dz = (exit.min[2] + exit.max[2]) / 2 - player[2];
    gloss.runtime.input.sync((Math.atan2(-dx, -dz) * 180) / Math.PI, -3);
    run(app, 2500);
    snap(app, '27-hub-pier-gates');
  }
}
