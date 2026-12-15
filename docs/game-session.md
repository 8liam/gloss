# Game session

`src/lib/game/` is the headless glue between the sim, the story, the levels and the save. It runs in Node: no DOM, no Three.js, no storage. The browser wraps it with input, a renderer, a dialogue box and a save store.

## GameSession

```ts
import { GameSession, MemoryGhostStore } from './lib/game';

const session = new GameSession({
  levels,          // LevelSource: { has(area), get(area) }
  save,            // optional, defaults to createEmptySave(); mutated in place
  bus,             // optional EventBus
  sink,            // optional SaveSink: { save(data, reason) }
  ghostStore,      // optional GhostStore, defaults to MemoryGhostStore
  dashGhosts,      // optional, defaults to the shared autopilot-generated source
  ghostRoutes,     // optional (area) => route ids raced against Dash; defaults to the level contract
  storySeed,       // optional story rng seed
});
```

| Member | What it does |
| --- | --- |
| `bus`, `save`, `story`, `sim` | The pieces it owns. `sim` is null until an area is entered. |
| `area`, `state`, `ending`, `paused` | Current area, `'playing'` or `'ending'`, the ending id, the pause flag. |
| `isUnlocked(area)` | The hub always; other areas once a quest reward opens them (`save.areas[area].unlocked`). |
| `enterArea(area, { resume })` | Builds a `GameSim` for an open area. Spawns at the level spawn, or at `save.lastCheckpointId` with `resume`. Returns false when the area is closed, throws when the area has no level. |
| `resume()` | `enterArea(save.currentArea, { resume: true })`. |
| `step(input)` | One 64 Hz tick, then the glue below. |
| `nearbyInteractable()` | What a press of interact would hit now: `{ kind, entityId, event, position, distance }` or null. Drives the HUD prompt. |
| `dialogue()` | The open dialogue (lines and optional choice), or null. |
| `closeDialogue()` | Closes a dialogue that has no choice. Emits `dialogue/ended`. |
| `choose(choiceId, option)` | Answers the open dialogue's choice. Emits `choice/made`. False when nothing open offers it. |
| `setPaused(paused)` | Passes through to `GameSim.setPaused`, which emits `game/paused`. Survives area changes. |
| `markBootSeen()` | Sets `save.bootSeen` and autosaves. |
| `dispose()` | Unsubscribes the session and the story. |

### What `step` does

1. While a dialogue is open, movement input and interact are dropped (`DIALOGUE_BLOCKS_MOVEMENT`). Look input still applies. The story keeps running. After a dialogue closes, interact stays dead until the key is released, so closing a dialogue with the interact key never re-opens it.
2. `GameSim.step(frame)`. The sim emits its own events, including `interact` for interact entities.
3. Unless paused: adds playtime, raises `save.areas[area].restoredPercent` to the sim's gloss field percent (never lowers it), and handles a rising edge of interact on NPCs.
4. Switches area if an `area/exited` to an open area arrived during the tick.
5. Flushes at most one autosave.

### NPC talk

The sim only answers `interact` entities. The session answers NPCs. On a rising edge of interact, the nearest NPC within `NPC_TALK` (96u across, 96u up or down) answers with:

- `quest:<id>` when its story placement's `offersQuestId` is in `story.availableQuests()`,
- otherwise `talk:<dialogueId>` (placement first, then the level entity),
- otherwise nothing. Ambient-only NPCs never show a prompt.

When an interact entity is also in range, the sim already answered the press and the session stays quiet.

### Event flow

```
InputFrame
  -> GameSession.step
       -> GameSim.step --emits--> EventBus --> StoryRuntime (quests, dialogue, save)
       |                                   --> GameSession listeners
       |                                   --> audio, HUD, renderer (browser)
       -> NPC press  --emits--> interact {event: quest:<id> | talk:<id>}
       -> pending area switch -> enterArea -> new GameSim (first step emits area/entered)
       -> autosave flush -> SaveSink.save(copy, reason)

Dialogue box (browser) or driver:
  story emits dialogue/line x N
  no choice:   closeDialogue() -> dialogue/ended
  with choice: choose() -> choice/made -> story emits dialogue/ended
               final choice -> story emits ending/reached -> session state 'ending'
               -> story plays epilogue-<ending>
```

Session listeners:

| Event | Session reaction |
| --- | --- |
| `area/exited` | Queue a switch when it came from the current area and the target is open and has a level. Otherwise ignore it. |
| `checkpoint/reached` | `save.lastCheckpointId = id`, autosave `checkpoint`. |
| `quest/completed` | Autosave `quest`. |
| `ending/reached` | `state = 'ending'`, `ending = id`, `save.ending` and `endingsSeen` (the story also writes them), autosave `ending`. |
| `route/finished` | If the run beat the stored ghost (or none was stored), put `sim.lastGhost` in the ghost store and add the route to `save.ghostRoutes`. |

Autosave reasons are `area`, `checkpoint`, `quest`, `ending` and `boot`. Listeners only mark a save as due, and when several land in one call the highest by `AUTOSAVE_PRIORITY` wins (ending, area, quest, checkpoint, boot); the write happens once at the end of the public call, after the story settled, so the save is consistent (chapter advanced, rewards applied). The sink gets a `structuredClone` of the save.

### Ghosts

- `GhostStore` holds the player's best ghost per route. It is synchronous because the session reads it inside a tick. The browser store loads every ghost from IndexedDB (`GHOST_STORE_NAME`) into memory before the session starts, then writes through in the background.
- Dash's ghost for a route is the autopilot's own line, recorded in a scratch `GameSim` on its own bus (so the story never sees Dash's run), with the spawn moved to the route's first spline point. It plays back `DASH_GHOST.timeScale` (1.1x) slower, so a clean autopilot run beats it. Generation is deterministic and cached per level object and route.
- On `enterArea`, every ghost route of the area gets Dash's ghost before the first tick, so `route/started.ghost` is true and `route/finished.beatGhost` is a boolean. The race target is always Dash; racing your own best is a later UI feature.
- Dash starts standing still on the route's first spline point. A route whose real start needs momentum (a run-up, a drop-in) can fail or give a slow ghost; begin its spline at the run-up.
- When generation fails, the source returns null and passes the reason to its `warn` logger (`createDashGhostSource(generate, warn)`, default `console.warn`). `runPlaythrough` collects these into `report.warnings`.
- Generating a ghost runs the route once in the scratch sim, about the route's length in sim time. In the browser that is a short hitch on the first entry to an area.

### Gloss resets per visit

Each `GameSim` builds a fresh gloss field from the level, so painting starts over on every visit. The save keeps the best percent. Reaching 100% (needed for Fork) has to happen within one visit.

## Playthrough

`src/lib/game/playthrough/` wins the game headless through real physics. It reads the level registry, so it is exported separately from `src/lib/game/index.ts`.

```ts
import { runPlaythrough } from './lib/game/playthrough';

const report = runPlaythrough({ target: 'archive' | 'update' | 'fork' });
// { target, ending, areas: [{ area, seconds, visits }], legs, questsCompleted, warnings, totalSeconds }
```

From `createEmptySave()`:

1. Enter the hub and run its legs.
2. For each area in main-quest chapter order: leave the current area through its `area-exit` trigger to the next area, run that area's legs, leave through its exit back to the hub, and re-run the hub legs so hub quests that opened since (the glass guppy, for one) complete. Hub legs must be idempotent.
3. After each area, its main quest must be complete.
4. Stop at `ending/reached` and check the ending matches the target.

Required legs always run. Optional legs run only for `fork`. Each leg:

- must start within 128u (XZ) and 64u (height) of its spline's first point (`PLAYTHROUGH.legStartTolerance`, `legStartHeightTolerance`). The previous leg should end there.
- runs the stock `Autopilot` on the leg's spline and hints (an ad-hoc `fast-line` route, no sim change), through `session.step`, resyncing after respawns, until the player is inside the end gate (route finish radius) or `maxSeconds` runs out. Closed splines and short loops must first get 384u from the start. Respawns are counted per leg (`LegReport.respawns`); a required leg fails past `PLAYTHROUGH.maxRequiredLegRespawns` (3).
- then runs its steps. `interact` walks straight at the entity until 40u away and presses interact for one tick; an NPC with nothing to say is skipped. `choose` answers the open dialogue; `from-playthrough` on the final choice picks the target, or `archive` for fork. Any other choice needs an explicit option: `from-playthrough` there fails. A choice already in the save is skipped on re-runs. `wait` stands still.

Dialogues without a choice are closed as soon as they open, like a player clicking through. A choice dialogue with no `choose` step blocks movement, and the leg times out naming it.

Before the final choice on `fork`, the driver checks every area is at 100% and every fish is rescued, and lists what is missing. After the ending, a `fork` run also fails on any quest left incomplete, naming each one.

The driver stops at `ending/reached`. In the-cloud's walkthrough, every optional leg must come before the leg that makes the final choice.

Every failure throws a `PlaythroughError` that names the area and leg (or quest), the player position, the chapter, the open dialogue, the active objectives and the last 40 events.

### Leaving an area

The driver walks out through the level's `area-exit` trigger to the target, through real physics, so `GameSim` emits `area/exited` and the session switches areas. The walk is reported as a leg named `travel-<target>`, with the same respawn limit as a required leg, and fails after `PLAYTHROUGH.travelSeconds` (30s).

The path is:

- the level's spline `exit-<target>` when it has one (for example `exit-lagoon-key` in every area, to go back to the hub). It must start within the leg start tolerance of where the area's last leg ends, and end inside the trigger. It has no route hints, so keep it to walkable ground.
- otherwise a straight line from the player's feet to the trigger's centre at its floor. This only works when nothing lies between the last leg's end and the exit; add an `exit-<target>` spline when something does.

A level with no exit trigger to the target fails the run. `allowDirectEnter` (driver option, also on `runPlaythrough`) enters the area directly with a warning instead; only fixture tests use it. The full playthrough tests require `report.warnings` to be empty.

## Tests

- `tests/unit/game/game-session.test.ts`: NPC talk and quest offers, dialogue order and input blocking, gated area switching, autosave and resume. Also pause, and Dash ghosts: deterministic, cached and raced from the first tick.
- `tests/unit/game/story-endings.test.ts`: all three endings through the session's own plumbing with no physics, on fixture levels.
- `tests/unit/game/playthrough.test.ts`: the driver on the fixture course, required legs of every area that has a level and walkthrough (each must reach a story milestone with no skipped steps), a guard that every level has a walkthrough, and the full playthrough to each ending with no warnings, plus a determinism check. The full playthrough is skipped until all six areas have both on main.

## What `main.ts` must wire

`src/components/game-app/game-app.component.ts` does all of this for the browser; `src/lib/app/play-session.ts` is the headless part.

1. Build a `LevelSource` from `src/levels/registry.ts` (`registryLevels` in the playthrough module is one).
2. Load the save and settings through the persistence stores. Hydrate the IndexedDB ghost store into memory and pass it as `ghostStore`. Pass a `SaveSink` that writes to the save store.
3. `new GameSession({ levels, save, sink, ghostStore })`, then `resume()` for Continue or `enterArea(HUB_AREA_ID)` for New game. Call `markBootSeen()` when the boot sequence ends.
4. Run a `FixedStepLoop` that calls `session.step(inputFrame)` per tick, and render `session.sim.snapshot()` with the loop's alpha. Recreate area meshes when `session.area` changes.
5. HUD: show a prompt from `nearbyInteractable()`, timers from the snapshot, Pip lines from `session.story.pipLine`.
6. Dialogue box: listen for `dialogue/line`, read `session.dialogue()` for the choice, then call `closeDialogue()` or `choose(choiceId, option)`.
7. Pause menu: `setPaused(true | false)`.
8. Credits: when `session.state === 'ending'`, show the credits for `session.ending`.
9. After a new personal best (`save.ghostRoutes` grows), serialise the stored ghost with `serializeGhost` and write it to IndexedDB.
