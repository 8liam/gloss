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

`tests/unit/tui/terminal-app.test.ts`: boot to title to new game renders lagoon-key in many colours; held W moves the player; E next to Ada opens her dialogue; Minimize shows a Pip line; quitting to the title keeps a Continue save and the next run skips the consent prompt. `tests/unit/tui/renderer.test.ts` projects a known box to the expected pixels and depth and checks near clipping, outlines and the gloss blend. `tests/unit/tui/persistence.test.ts` covers the XDG path, file round trips, corrupt files and that the terminal's static level list matches the browser's.
