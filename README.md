# GLOSS

A first-person movement game in the Frutiger Aero style. The year is 2008, the future got built, and an update called Clarity is flattening it district by district. Go fast enough and the gloss comes back.

Work in progress. Physics by [@unsurf/cs-movement](https://github.com/unsurf/cs-movement) (Apache-2.0).

## Quick start

GLOSS runs in a terminal by default. It needs Node 24 or later and a truecolor terminal. It is tuned for 160 by 48 cells.

```console
$ npx gloss           # play in this terminal
$ npx gloss --web     # serve the browser build (Three.js) and open it
$ npx gloss --fps     # show the measured frame rate
$ npx gloss --bench 8 # scripted 8 s run, timings printed as JSON to stderr
```

From a checkout, `npm run tui` starts the terminal game from source and `npm run dev` starts the browser build.

### Terminal controls

| Key | Action |
| --- | --- |
| W A S D | move |
| Space | jump (hold to bunny hop) |
| C | duck (Ctrl works in terminals with the kitty keyboard protocol) |
| Shift | walk |
| E | talk, use |
| Arrows or J L / I K | turn / look up and down |
| F | cruise: keep running forward without holding W |
| R | back to the last checkpoint |
| Esc | pause |

Most terminals report a held key only by repeating the last key pressed, so holding W and tapping D can drop W. Terminals with the kitty keyboard protocol (kitty, Ghostty, WezTerm) report presses and releases and play best. F turns on cruise for the others.

Saves, settings and ghosts are JSON files in `$XDG_CONFIG_HOME/gloss`, or `~/.config/gloss` when that is unset. The terminal build has no sound. The terminal bell can mark checkpoints and finishes (Settings, off by default).
