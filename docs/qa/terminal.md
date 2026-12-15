# Terminal mode QA

Frames and timings for `npx gloss`, the `tui` front end. The browser build is unchanged.

## Snapshots

`npx tsx scripts/terminal-qa.ts` drives the app through `createTestApp` at 160 by 48 cells and writes each frame twice to `terminal/`: `.txt` is the screen as text, `.ans` is the same frame with truecolor escapes. Run `cat docs/qa/terminal/04-lagoon-key-spawn.ans` in a truecolor terminal at least 160 columns wide to see it.

| File | What it shows |
| --- | --- |
| `01-boot` | Halcyon OS boot, loading lines |
| `02-consent` | Halcyon Account Control, two Allow buttons |
| `03-title` | title menu over the hub backdrop |
| `04-lagoon-key-spawn` | new game, first frame in lagoon-key |
| `05-talk-prompt` | walking up to Ada, `[E] Talk` |
| `06-dialogue` | Ada's first line, 1/6 |
| `07-pause` | pause menu |
| `08-settings` | settings, physics rows locked |
| `10-media-district`, `-flat` | dusk preset; facing the first flat region |
| `11-aquarium-plaza`, `-flat` | facing the flat plaza: grey, outlined |
| `20-districts` | Districts menu: six areas, restored, best time, story status, blurb and unlock rule |
| `21-free-roam-lagoon-key` | free roam, hub: title card, `FREE ROAM` chip, task and compass |
| `22-free-roam-aquarium-plaza` | free roam, plaza title card; compass to the pier back to the hub |
| `23-free-roam-skyrail-heights` | free roam, Heights title card |
| `24-free-roam-greenhouse-arcology` | free roam, arcology title card |
| `25-free-roam-media-district` | free roam, Media District title card |
| `26-free-roam-the-cloud` | free roam, the Cloud title card |
| `27-hub-pier-gates` | story save at the hub, facing the piers: five gate signs, all `[locked]`, grey barriers |

The free-roam frames come from `createGlossApp({ startArea })`, the same path as `npx gloss --area <id>`.

## Finding the areas

A player reported that the terminal build seemed to have one map. The other five areas were behind pier exits that only the story opens, and nothing on screen said so. Now:

- Districts on the title menu and `--area <id>` start free roam in any area.
- Pier gates have name signs drawn over the 3D view (`src/tui/gate-labels/`). Locked ones say `[locked]` and have a grey barrier sprite. Signs that would overlap move up a row.
- Walking into a locked exit makes Pip name the quest that opens it, at most once every 3 s per gate. The area does not change.
- The HUD shows the area title card for 2 s after each area change, the active task with main quests first, and a compass line.

Free roam is a separate in-memory session: a copy of the stored save with all six areas unlocked, no save sink, and its own in-memory ghost store. `GameRuntime.persist` does nothing in free roam, so pause, quit to title and exit leave `save.json` and `ghosts.json` alone. A test counts storage writes to check this. Unlocking for the session on the real save would not work: entering an area makes the story mark it unlocked and set it as the current area, and both would be saved.

The shared area list, blurbs, unlock hints and `--area` parsing live in `src/lib/game/districts.ts`, and the compass logic is in `src/lib/game/waypoint.ts`. Neither file imports tui, so the browser build can use them.

## Frame rate

Measured on an Apple M6, Node 26.15, in a pty at 160 by 48 with `COLORTERM=truecolor`:

```console
$ node bin/gloss.mjs --bench 8
```

`--bench` starts a new game with cruise on and Space and Right held, so the camera turns and bunny hops across lagoon-key for the whole run.

| Run | App fps | Render ms (mean) | Render ms (worst) |
| --- | --- | --- | --- |
| 5 s | 60.2 | 1.89 | 5.9 |
| 8 s | 60.1 | 1.41 | 6.16 |
| 8 s, after the full test suite | 60.2 | 4.02 | 6.40 |

### Renderer before and after the allocation pass

Measured headless, so the terminal plays no part: `createGlossApp` with the `--bench` options inside `createTestApp` at 160 by 48, 500 frames of 16 ms, same machine. Three runs each. The two sets of numbers above and below come from different methods; compare within a table, not across.

| Build | Render ms (mean) | Render ms (worst) |
| --- | --- | --- |
| Before | 1.99, 2.00, 1.98 | 5.40, 5.10, 5.37 |
| After | 1.73, 1.73, 1.74 | 5.30, 5.48, 5.40 |

About 13% off the mean. The pass removed the array `ray()` returned twice per pixel, replaced `Math.hypot` with `Math.sqrt`, moved the horizon and fog colour unpacking out of the pixel loop, skipped specular and rim for matte materials, and reused buffers for vertex transforms and blended-face sorting. Every cell of ten sampled frames is identical before and after. The worst frame did not move. Render time wraps `SoftwareRenderer.render` only, so the app-side savings (the uncollected-sprite list is cached until a pickup, and one sprite array is reused) are not in these numbers.

The app is capped at 60 fps and held it in every run, so the target of 30 fps has about 2x headroom before counting the renderer's spare time. Render time is the software rasteriser, shading and the copy into `tui` cells. It does not include `tui` diffing and writing to the terminal, which these numbers do not isolate. The 8 s run wrote 57 MB of escapes, about 7 MB/s; a slow terminal emulator will drop frames on its side before the game does. Render scale in Settings (50%, 75%, 100%) cuts both.

## Worse than the browser

- Resolution: 160 by 96 pixels. Distant rails, signs and gadgets are a few pixels, and text in the world is unreadable.
- No textures, normal maps, clouds, bloom, reflections or water ripples. Faces are flat shaded with a world-space checker; water is a tinted translucent plane.
- Sprites, not models: NPCs, orbs, fish and Flatteners are billboards, and a sprite behind glass draws over the glass.
- Props (decorative entities) and checkpoint markers are not drawn.
- No sound. The terminal bell is the only cue, and it is off by default.
- Input: most terminals repeat only the last key held, and a key counts as held for 500 ms after its last repeat. Holding W and tapping D can drop W, and stopping lags by up to half a second. Kitty-protocol terminals do not have this. F (cruise) is the workaround elsewhere.
- Ctrl alone needs the kitty protocol, so C is the duck key.
- No ambient citizen chatter.

## Checked by tests

`tests/unit/tui/terminal-app.test.ts`, driven by keys through `createTestApp`: boot to title to new game renders lagoon-key in many colours; held W moves the player; turning with J and L and walking to Ada, then E, opens her dialogue; Enter through the final council and Down, Enter on the choice emits `choice/made`, and Down does not pitch the view while choosing; walking into the Skyrail Heights exit loads that area; R respawns at the checkpoint; the sim tick does not advance while paused with Esc and does after a second Esc; Minimize shows a Pip line; quitting to the title keeps a Continue save and the next run skips the consent prompt. `tests/unit/tui/tty-guard.test.ts` covers the message for a pipe or file. `tests/unit/tui/renderer.test.ts` projects a known box to the expected pixels and depth and checks near clipping, outlines and the gloss blend. `tests/unit/tui/persistence.test.ts` covers the XDG path (a relative `XDG_CONFIG_HOME` is ignored), file round trips, corrupt files (set aside as `<name>.corrupt`), failed writes that report instead of throwing and leave no temp file, and that the terminal's static level list matches the browser's.
