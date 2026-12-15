# Browser build QA

`npm run build && npm run test:e2e` runs `tests/e2e/game.spec.ts` on headless Chromium with SwiftShader:

- free roam in each of the six areas (`?area=<id>&preset=potato`): frames render, holding W and tapping Space with the real keyboard moves the player, no console or page errors
- the same on the forced WebGL2 backend (`?webgl`)
- boot (fast), the double Allow prompt, title, New game, the hub, the objective on the HUD, Esc to pause and resume
- title Districts into skyrail-heights, with the story save in localStorage unchanged

SwiftShader has no WebGPU adapter, so every e2e run uses the WebGL2 backend. Headless Chromium also refuses pointer lock, so the tests move with the keyboard only; mouse look is not covered.

## Same as the terminal

The flow and wiring match `src/tui/app/app.component.ts` and `src/lib/tui/runtime/game-runtime.ts`: one `GameSession` per run, 64 Hz fixed tick with interpolation, Continue resumes at the last checkpoint, New game keeps the boot flag, Pip comments on high speed, idling and falls, quest and Dash toasts, R respawns, credits roll after the epilogue closes.

## Differences

- Title: Credits and the "Turn off afternoon" joke window instead of Quit. A browser tab cannot quit.
- The boot sequence and the Allow prompt are one screen (`src/components/boot`); the terminal shows them as two.
- Mouse look under pointer lock; the terminal turns with the arrow keys and has cruise (F). F is the fly camera on `showcase.html` only.
- Audio: adaptive score, SFX and voice blips. Level `sound` entities play their catalogue sound when you walk into their radius.
- Photo mode (P) and the gloss meter, timers and restoration on a glass HUD.
- Free roam keeps ghosts in memory only, so the story save's `ghostRoutes` and IndexedDB stay in step.
