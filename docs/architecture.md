# Architecture

GLOSS keeps three layers apart. The engine and presentation may import game logic. Game logic never imports the engine, Three.js, Web Audio or the DOM, so it runs headless in Node.

## Layers and owners

| Path | Layer | Runs in Node | Owns |
| --- | --- | --- | --- |
| `src/lib/contracts/` | Shared types | yes | ids, units, level format, events, save, settings, story data schemas, sim snapshot |
| `src/lib/sim/` | Game logic | yes | fixed-tick loop, `PlayerController` wrapper, level-to-`World` builder, triggers, checkpoints, gloss meter, gloss-field painting, Flatteners, orbs, route timers, ghosts, autopilot driver |
| `src/lib/story/` | Game logic | yes | quest runtime, dialogue runner, ambient chatter, endings, save mutations |
| `src/levels/<area-id>/` | Data | yes | one level per area, its quests, dialogue and fast-line route |
| `src/lib/engine/` | Presentation | no | renderer (WebGPU, WebGL2 fallback), level meshing, materials, sky, water, post, camera effects, quality presets, frame graph |
| `src/lib/gloss/` | Presentation | no | gloss-to-flat material cross-fade, gloss-field texture upload, outline pass |
| `src/lib/audio/` | Presentation | no | adaptive score, synth, SFX, spatial audio, buses |
| `src/components/` | Presentation | no | boot, title desktop, menus, settings, pause, HUD, Pip, dialogue box, photo mode |
| `src/lib/tui/`, `src/tui/` | Presentation (terminal) | yes | the `npx gloss` front end on `tui`: software first-person renderer (half-block truecolor, z-buffer, gloss field sampled per pixel), held-key input to `InputFrame`, `GameSession` at 64 Hz, HUD, boot, consent, menus, settings, file-backed saves under `~/.config/gloss`. No audio. Entry `src/terminal-main.ts`, built to `dist/terminal/gloss.mjs` |
| `src/lib/app/` | Presentation (browser) | partly | the browser game: `PlaySession` (headless, the web twin of the terminal's `GameRuntime`), free roam, the IndexedDB ghost store, level `sound` emitters. `src/components/game-app/` wires engine, UI, audio, input and persistence (lib never imports components). Entry `src/main.ts`; the engine showcase is `src/showcase-main.ts` at `showcase.html` |
| `src/lib/assets/` | Shared | yes | catalogue from level `propId` and `soundId` to the renderer's procedural props and the synth's sounds |
| `src/utils/` | Pure helpers | yes | math, rng, easing |

## Rules

- Units: level data and physics use Source units (1u = 1 inch, Y-up). Convert to metres only through `src/lib/contracts/units/units.config.ts`, at the sim-to-render boundary.
- Physics: all player movement goes through `@unsurf/cs-movement`. Never write player physics. Never call `bindInput`, `loadSettings` or `saveSettings` from the library. Drive `player.input`, `yaw` and `pitch` from an `InputFrame`.
- Tick: fixed 64 Hz (`PHYSICS_DT`). Rendering interpolates with `prevPosition` and `position` from `SimSnapshot`.
- Communication: the sim emits `GameEvent`s on an `EventBus`. Story, audio, UI and renderer listen. Presentation reads `SimSnapshot` each frame.
- Ghosts: the sim owns ghost existence. It sets `route/finished.beatGhost` to null when no ghost was loaded for the run, and the ghost store's writer keeps `save.ghostRoutes` in step. The story only reads `beatGhost`.
- Dialogue: the story runtime emits `dialogue/line`s. The dialogue box reads `getDialogue(id)` for the choice, emits `choice/made`, and the runtime then emits `dialogue/ended`. See DESIGN.md, runtime contract.
- Validation: level data, save files and settings parse through their zod schemas at load.
- Constants go in `*.config.ts`. Files and folders are kebab-case.
- Water: the library has no swimming. Water is a visual surface over a solid floor, or a `water` trigger that respawns.
