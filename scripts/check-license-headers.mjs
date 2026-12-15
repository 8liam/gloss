// Fails the build if the Apache-2.0 @license header of @unsurf/cs-movement
// was stripped from the bundle, once the game imports the library.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ASSETS_DIR = 'dist/assets';
const MARKER = '@unsurf/cs-movement';

if (!existsSync(ASSETS_DIR)) process.exit(0);
const js = readdirSync(ASSETS_DIR).filter((f) => f.endsWith('.js'));
const bundle = js.map((f) => readFileSync(join(ASSETS_DIR, f), 'utf8')).join('\n');
const usesLib = bundle.includes('surfedSinceGrounded');
if (usesLib && !bundle.includes(MARKER)) {
  console.error(`License header for ${MARKER} missing from bundle.`);
  process.exit(1);
}
