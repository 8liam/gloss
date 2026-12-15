# GLOSS

A first-person movement game in the Frutiger Aero style. The year is 2008, the future got built, and an update called Clarity is flattening it district by district. Go fast enough and the gloss comes back.

Work in progress. Physics by [@unsurf/cs-movement](https://github.com/unsurf/cs-movement) (Apache-2.0).

## Quick start

GLOSS runs in a terminal by default. It needs Node 24 or later and a truecolor terminal. It is tuned for 160 by 48 cells.

```console
$ npx gloss           # play in this terminal
$ npx gloss --web     # serve the browser build (Three.js) and open it
$ npx gloss --fps     # show the measured frame rate
$ npx gloss --area skyrail-heights # free roam one area, nothing saved
$ npx gloss --bench 8 # scripted 8 s run, timings printed as JSON to stderr
```

From a checkout, `npm run tui` starts the terminal game from source and `npm run dev` starts the browser build. Flags go after `--`: `npm run tui -- --area the-cloud`.

### Areas and districts

The game has six areas. A new game starts in Lagoon Key, the hub. The other five sit at the end of five piers south of the dock gate, and the story opens them one at a time: finish "First sync of the day" for Aquarium Plaza, then each chapter's main quest opens the next. Each pier gate has a sign with its area's name. A locked gate has a grey barrier and `[locked]` on its sign, and walking into it makes Pip name the quest that opens it.

The HUD shows the area's name for two seconds on arrival, the active task (main quest first), and a compass line: an arrow, the target and its distance. The target is the task's trigger, orb or NPC in this area, or the pier exit toward the task's area, or the nearest exit when there is no task.

Districts, on the title menu, lists all six areas with a blurb, how much of each is restored and the best route time from your save. Picking one starts free roam there. `--area <id>` (or `--area=<id>`) does the same from the command line and skips the menus, and cannot be combined with `--bench`. With `--web` it opens the browser build at `?area=<id>`; ids are `lagoon-key`, `aquarium-plaza`, `skyrail-heights`, `greenhouse-arcology`, `media-district` and `the-cloud`.

Free roam plays a copy of your save with every area open. The copy is never written: no autosave, no save on pause or quit, and route ghosts stay in memory. Quitting to the title throws it away, and Continue picks the story up where it was.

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
| Esc | pause; back out of Districts and Settings |

Most terminals report a held key only by repeating the last key pressed, so holding W and tapping D can drop W. Terminals with the kitty keyboard protocol (kitty, Ghostty, WezTerm) report presses and releases and play best. F turns on cruise for the others.

Saves, settings and ghosts are JSON files in `$XDG_CONFIG_HOME/gloss`, or `~/.config/gloss` when that is unset. The terminal build has no sound. The terminal bell can mark checkpoints and finishes (Settings, off by default).

### Browser controls

The browser build plays the same game: boot, title, the hub and the five districts, quests, Flatteners, routes against Dash's ghost, endings and credits. Click the game to capture the mouse.

| Key | Action |
| --- | --- |
| Mouse | look (pointer lock) |
| W A S D | move |
| Space or wheel | jump |
| Ctrl | duck |
| Shift | walk |
| E | talk, use, next line |
| R | back to the last checkpoint |
| P | photo mode |
| Esc | pause |

Keys rebind in Settings. Saves and settings live in localStorage and ghosts in IndexedDB. Title > Districts drops you into any area without touching your story save.

Pages and flags for development:

| URL | What it does |
| --- | --- |
| `/?area=<area-id>` | skip boot and title, free roam in that area |
| `/?webgl` | force the WebGL2 backend |
| `/?preset=potato` | graphics preset for this page load |
| `/?fastboot` | short boot sequence |
| `/showcase.html` | engine showcase on the dev sandbox: fly camera (F), `?bench`, `?pose`, `?preset` |
| `/ui-lab.html`, `/audio-lab.html` | every UI screen; the audio system |
