import { runApp } from 'tui';
import { staticLevels } from './levels/static-registry';
import { DISTRICT_ORDER, parseAreaArg } from './lib/game';
import { createMemoryStorage } from './lib/persistence';
import { createFileStorage, defaultConfigDir } from './lib/tui/persistence/file-storage';
import { createTerminalStores } from './lib/tui/persistence/stores';
import { TERMINAL_TEXT } from './lib/tui/terminal/terminal.config';
import { ttyProblem } from './lib/tui/terminal/tty-guard';
import { createGlossApp } from './tui/app/app.component';
import type { BenchResult } from './tui/app/app.types';

/** `gloss` in a terminal. Flags: --area <id>, --bench <seconds>, --fps, --help. */
const HELP = `gloss: a first-person movement game in your terminal.

Usage: gloss [--web] [--area <id>] [--fps] [--bench <seconds>]

  --web            open the browser build instead
  --area <id>      free roam in one area, every area open, nothing saved
                   ids: ${DISTRICT_ORDER.join(', ')}
                   --area=<id> works too; with --web it opens the browser at ?area=<id>
  --fps            show the measured frame rate
  --bench <s>      play a scripted new game for <s> seconds, then print timings
  --help           this text

Saves live in ${defaultConfigDir()}. Needs Node 24 or later and a truecolor terminal.
`;
const BENCH_DEFAULT_SECONDS = 10;
const BELL = '\x07';
/** Exit code for a bad flag. */
const USAGE_ERROR = 2;

function flagValue(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

async function main(args: readonly string[]): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(HELP);
    return 0;
  }
  const area = parseAreaArg(args);
  if (area.kind === 'error') {
    process.stderr.write(`gloss: ${area.message}\n`);
    return USAGE_ERROR;
  }
  if (area.kind === 'area' && args.includes('--bench')) {
    process.stderr.write(`${TERMINAL_TEXT.areaWithBench}\n`);
    return USAGE_ERROR;
  }
  const noTty = ttyProblem(process.stdin, process.stdout);
  if (noTty !== null) {
    process.stderr.write(`${noTty}\n`);
    return 1;
  }
  const benchArg = args.includes('--bench') ? Number(flagValue(args, '--bench') ?? BENCH_DEFAULT_SECONDS) : null;
  const benchSeconds = benchArg !== null && Number.isFinite(benchArg) && benchArg > 0 ? benchArg : null;
  // A benchmark starts a new game: keep it in memory so it never touches the real save.
  const configDir = defaultConfigDir();
  // A failed write must not crash a tick or garble the screen: keep the first one and print it after exit.
  let saveError: unknown = null;
  const storage =
    benchSeconds !== null
      ? createMemoryStorage()
      : createFileStorage(configDir, {
          onError: (error) => {
            saveError ??= error;
          },
        });
  const stores = createTerminalStores(storage);
  let benchResult: BenchResult | null = null;
  let stop: () => void = () => undefined;
  const gloss = createGlossApp({
    stores,
    levels: staticLevels,
    bell: () => void process.stdout.write(BELL),
    onQuit: () => stop(),
    showFps: args.includes('--fps'),
    ...(area.kind === 'area' ? { startArea: area.area } : {}),
    ...(benchSeconds !== null
      ? {
          bench: {
            seconds: benchSeconds,
            onDone: (result: BenchResult) => {
              benchResult = result;
              stop();
            },
          },
        }
      : {}),
  });
  const app = runApp(gloss.options);
  stop = () => app.stop();
  const code = await app.done();
  if (benchSeconds === null) gloss.runtime.persist();
  gloss.runtime.dispose();
  if (saveError !== null) {
    const reason = saveError instanceof Error ? saveError.message : String(saveError);
    process.stderr.write(`${TERMINAL_TEXT.saveFailed.replace('{dir}', configDir)} ${reason}\n`);
  }
  if (benchResult) process.stderr.write(`${JSON.stringify(benchResult, null, 2)}\n`);
  return code;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    process.stderr.write(`gloss: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`);
    process.exit(1);
  },
);
