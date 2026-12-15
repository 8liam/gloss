# Browser build QA

`npm run build && npm run test:e2e` runs `tests/e2e/game.spec.ts` on headless Chromium with SwiftShader:

- free roam in each of the six areas (`?area=<id>&preset=potato`): frames render, holding W and tapping Space with the real keyboard moves the player, no console or page errors
- the same on the forced WebGL2 backend (`?webgl`)
- boot (fast), the double Allow prompt, title, New game, the hub, the objective on the HUD, Esc to pause and resume
- title Districts into skyrail-heights, with the story save in localStorage unchanged
- `tests/e2e/dialogue.spec.ts`: Continue a seeded save at the-cloud's server hall, walk to Ada, talk with E, then answer the finale choice once with the mouse and once with ArrowDown and Enter; the choice lands in the save and the screen never leaves the HUD

SwiftShader has no WebGPU adapter, so every e2e run uses the WebGL2 backend. Headless Chromium also refuses pointer lock, so the tests move with the keyboard only; mouse look is not covered, and neither is the pointer lock release when a dialogue opens (check that by hand: talk to an NPC, the cursor must appear for the choices, and the view locks again when the dialogue closes).

Movement and interact are sampled once per frame, and SwiftShader frames are slow, so the tests hold keys for a few hundred milliseconds instead of tapping them.

CI runs the same suite in the `e2e` job of `.github/workflows/ci.yml` (Ubuntu, headless Chromium, one retry with a trace; the report and traces upload as an artifact on failure). Locally: `npm run build && npm run test:e2e`.

## Same as the terminal

The flow and wiring match `src/tui/app/app.component.ts` and `src/lib/tui/runtime/game-runtime.ts`: one `GameSession` per run, 64 Hz fixed tick with interpolation, Continue resumes at the last checkpoint, New game keeps the boot flag, Pip comments on high speed, idling and falls, quest and Dash toasts, R respawns, credits roll after the epilogue closes.

## Differences

- Title: Credits and the "Turn off afternoon" joke window instead of Quit. A browser tab cannot quit.
- The boot sequence and the Allow prompt are one screen (`src/components/boot`); the terminal shows them as two.
- Mouse look under pointer lock; the terminal turns with the arrow keys and has cruise (F). F is the fly camera on `showcase.html` only.
- Audio: adaptive score, SFX and voice blips. Level `sound` entities play their catalogue sound when you walk into their radius.
- Photo mode (P) and the gloss meter, timers and restoration on a glass HUD.
- Free roam keeps ghosts in memory only, so the story save's `ghostRoutes` and IndexedDB stay in step. Both builds build the free-roam save with `freeRoamSave` from `src/lib/game/districts.ts`.
- No objective compass: the terminal's `waypoint.ts` arrow is terminal-only for now.
- Boot waits at most `GHOST_DB.hydrateTimeoutMs` for stored ghosts, so a blocked IndexedDB upgrade does not stop the game from starting.
