# Movement: @unsurf/cs-movement 0.4.4 capability check

What the movement library can do for GLOSS, and the measured envelope level designers build against.

Units are Source units (1u = 1 inch), Y-up. All numbers come from `tests/unit/movement-envelope.test.ts`, run headless in Node at the game's fixed 64 Hz tick (`dt = 1/64`), driving `PlayerController` through `player.input` and `player.yaw`. Rerun with `npx vitest run tests/unit/movement-envelope.test.ts`; the measured values print at the end of the run. Library paths below are relative to `node_modules/@unsurf/cs-movement/`.

## Capabilities

| Feature | Status | Evidence |
| --- | --- | --- |
| Bunnyhop | Yes. `autobhop` re-jumps every grounded tick while jump is held. `bhopSpeedClamp` caps takeoff at 1.1x max speed | `dist/player/Jump/Jump.js` (`checkJump`, `BHOP_MAX_SPEED_FACTOR`); test `a. autobhop with scripted air-strafe, 30 s` |
| Air-strafe | Yes. Source `AirAccelerate` with the 30 u/s wish cap and no velocity cap | `dist/physics/AirAccelerate/AirAccelerate.js` (`airAccelerate`, `AIR_SPEED_CAP`); test group `a.` |
| Surf | Yes, from collision alone. Any face with `0.05 < normal.y < 0.7` clips with zero speed loss and sets `player.surfing` | `dist/player/TryPlayerMove/TryPlayerMove.js` (`overbounceFor`), `STANDABLE_NORMAL` in `dist/constants.js`; test group `d. surf ramps via brushFromOrientedBox` |
| Crouch-jump | Yes. Ducking in the air pulls the feet up 18u (72u hull to 54u) | `dist/player/Duck/Duck.js` (`updateDuck`), `HULL_DUCK_HEIGHT`; test `max crouch-jump ledge (duck at apex)` |
| Ladders | Yes. `LadderVolume` = brush + `facing`. Climb 200 u/s, fastclimb, jump-off | `dist/player/Ladder/Ladder.js` (`checkLadder`, `ladderMove`), `LADDER_SPEED`, `LADDER_JUMP_OFF_SPEED`; test group `e. ladders` |
| Arbitrary convex brushes | Yes. `Brush` is any plane list plus an AABB; trace is a Minkowski-expanded box clip | `dist/physics/Collision/Collision.js` (`traceBox`, `brushFromAABB`, `brushFromOrientedBox`); test group `f. hand-built convex brushes` |
| Water / swimming | **No.** Nothing in the package mentions water, swim, buoyancy or liquid | `grep -rli "water\|swim" node_modules/@unsurf/cs-movement/dist` returns nothing |
| Stamina | Yes, CS2-style pool, off by default | `dist/physics/Stamina/Stamina.js` (`addStamina`, `staminaPenaltyMultiplier`), `settings.stamina` |
| Perf (perfect-bhop carry) | Yes, off by default. Restores landing speed on a manual one-tick rejump and soft-caps air speed at `perf.maxAirSpeed` (390). Never applies to autobhop | `dist/physics/PerfBonus/PerfBonus.js` (`applyAirSpeedCeiling`), `dist/player/Jump/Jump.js` |
| Performance | 30 s of simulated autobhop (1920 ticks) runs in about 1 to 3 ms on the dev machine. Cost is not a concern for one player | measured times print in the run output (not asserted) |
| Headless | `tick()` never touches the DOM. Only `bindInput`, `loadSettings` and `saveSettings` need a browser | `dist/player/PlayerController.js`; this whole test file runs in Node |

## Envelope at 64 Hz

### Bhop speed after 30 s

Scripted optimal strafe: autobhop held, one strafe key per hop (alternating each hop), yaw locked to the velocity heading so the wish direction stays perpendicular to velocity. A 1 s ground run-up comes first.

| `bhopSpeedClamp` | `noPrestrafe` | Speed after 30 s |
| --- | --- | --- |
| true | true | 344.7 u/s |
| true | false | 344.7 u/s |
| false | true | 1337.8 u/s |
| false | false | 1337.8 u/s |

With the clamp on, every takeoff is cut to 275 u/s (1.1 x 250) and one hop of strafing adds about 70 u/s before landing. With it off, speed compounds: each air tick of perfect strafing adds 900 to speed squared, so speed grows as the square root of airtime. A human will land below the scripted number. Treat 1338 u/s as the ceiling for 30 s, not a typical value.

`noPrestrafe` has no effect on autobhop. It only caps speed inside `walkMove`, and with autobhop the jump fires on the tick after landing, before `walkMove` runs, so the ground cap never sees the player. Test: `noPrestrafe does not cap autobhop speed (walkMove never runs between hops)`. It does bite if the player stops hopping and lands: ground speed is then cut to run speed (250) at once.

### Heights

| Measure | Value | Notes |
| --- | --- | --- |
| Standing-jump ledge | 56.8u | Theory 57u apex; 64 Hz sampling loses 0.2u. Design to 56u |
| Crouch-jump ledge (duck at apex) | 74.8u | Apex plus 18u feet pull-up. Design to 74u |
| Step height (walking) | 18.0u | `STEP_HEIGHT`. Stairs up to 18u per step need no jump |

Ledge tests start with the hull 0.5u from the wall, so air control is not the limit. Derived, not tested: from a standstill well back from the wall, a standing jump reaches less, because air acceleration from rest is capped at 30 u/s (`AIR_SPEED_CAP`).

### Gaps (flat takeoff and landing, jump at the very edge)

| Takeoff speed | Max gap edge to edge |
| --- | --- |
| 250 u/s | 220.5u |
| 400 u/s | 333.8u |

Flight time of a flat jump is 0.755 s (2 x 301.99 / 800). Gap is speed x 0.755 plus up to 32u, because the hull can hang 16u off the takeoff edge and catch 16u of the landing edge. The 400 u/s run has `bhopSpeedClamp: false`. Derived, not tested: with the clamp on, a 400 u/s takeoff is cut to 275 u/s, so the gap shrinks to about 240u (275 x 0.755 + 32).

### Surf

| Ramp angle | Result |
| --- | --- |
| 40 deg | Standable. Player grounds, `surfing` stays false |
| 45 deg | Standable (`normal.y` 0.707 >= 0.7) |
| 46 deg | Surf |
| 50 deg | Surf. 600 u/s entry holds 600.2 u/s after 1 s, never grounds |
| 60 deg | Surf. 600 u/s holds 600.1 u/s |
| 70 deg | Surf. 600 u/s holds 600.0 u/s |

Usable band: from 45.57 deg (`STANDABLE_NORMAL` 0.7) up to 87.1 deg (`normal.y` 0.05, below which the face counts as a wall). 50 to 70 deg is the measured, comfortable range. Speed on a ramp is held while the player strafes into it; it only grows from gravity as they lose height, so long downward ramps are the speed source. From the library README (not tested here): surf speed is not capped by `bhopSpeedClamp`, `noPrestrafe` or `perf`, because surfing never runs through `walkMove` and is exempt from the perf squeeze.

Ramps are built with `brushFromOrientedBox(center, halfExtents, ax, ay, az)`, tilting `ay` away from world up. Hand-built plane lists work too: a 60 deg wedge surfs (test `60 deg wedge surfs`).

### Ladders

| Measure | Value |
| --- | --- |
| Climb, W facing the ladder | 200.0 u/s |
| Fastclimb, 45 deg off with W + strafe | 282.8 u/s (200 x sqrt 2) |
| Jump-off | 270.0 u/s, straight out along `facing` |

From the library README and `player/Ladder/Ladder.config` (not tested here): climb direction follows pitch, so looking down with W descends. After jump-off the ladder cannot be regripped for a short cooldown (`ladderCooldown`).

### Convex brushes

A wedge built from five hand-written planes (45 deg slope, flat base, vertical back, two side caps) behaves correctly: a player dropped inside the wedge's AABB but above the slope falls to the slope and rests at y = x + 16 with `groundNormal` equal to the slope normal, and the vertical back face stops a walking player at x = 128 + 16. Collision uses the planes, not the AABB; the AABB is only a broad-phase bound and must enclose the brush.

## Recommended GLOSS settings

GLOSS is a speed game, so speed has to stack and stay.

```ts
const settings: Settings = {
  ...structuredClone(DEFAULT_SETTINGS),
  autobhop: true,
  bhopSpeedClamp: false, // speed compounds across hops; with it on, bhop tops out near 345 u/s
  noPrestrafe: false,    // no effect on autobhop, but true would cut speed to 250 on any landing without a rejump
  airAccelerate: 100,    // keep the default
};
```

Reasons:

- `bhopSpeedClamp: false` is the setting that matters. It moves 30 s bhop speed from 345 to about 1340 u/s.
- `noPrestrafe: false`. With autobhop it changes nothing measurable, but a player who lets go of jump for one tick on landing would lose all speed above 250 u/s at once. For a speed game that punishment is wrong.
- `airAccelerate: 100`. At 64 Hz any value above about 7.7 already gives the full 30 u/s per-tick gain for a perfect strafe (`airAccelerate x 250 / 64 >= 30`), so the value does not raise the ceiling. A high value makes off-angle strafes still gain speed and gives sharp air turns, which is friendlier to new players. CS:GO's 12 would feel stiff.
- Leave `stamina.enabled` and `perf.enabled` off. Stamina slows hopping; perf soft-caps air speed at 390 u/s and never pays out under autobhop.

Level design consequences with these settings: gaps scale with speed (about 0.755u of gap per u/s of speed, plus 32u), so a route that expects 600 u/s can use gaps near 480u. Heights do not scale with speed: 56u and 74u are hard limits regardless of how fast the player goes.

## Water

Water and swimming are not in the library. There is no water volume type, no buoyancy, no swim movement and no submerged state on `PlayerController` (verified by grep over `dist/`, see the capability table). GLOSS treats water as one of two things:

- a visual surface over a solid floor, so the player runs or hops across it as normal ground, or
- a respawn trigger volume checked by the game against `player.origin`, then `player.respawn()` or a manual reposition.

Real water movement (sinking, swimming, surfacing) would need a feature request to the library upstream.

## Integration rules

- Do not call `player.bindInput()`. It hardcodes WASD, Space, Shift, Ctrl, C and R on `window`, and GLOSS needs rebindable keys. Write the game's own input layer into `player.input` and `player.yaw` / `player.pitch` each tick, as the test does.
- Do not call `loadSettings()` or `saveSettings()`. They use one fixed `localStorage` key shared by every app on the origin. Persist GLOSS settings under GLOSS's own key, validated with zod.
- Tick at a fixed 64 Hz with an accumulator and render with `prevPos` / `currPos` interpolation. All numbers here are for `dt = 1/64`.
- Apache-2.0 obligations: ship the library's `LICENSE` and `NOTICE` with every distribution, including bundled and minified builds; keep the `@license` header comments intact (do not configure the minifier to strip them); mark any modified library files as changed; do not use "unsurf" or the author's name to promote GLOSS. `npm run build` already runs `scripts/check-license-headers.mjs`, which fails if the library's `@license` header is missing from the bundle. GLOSS's `package.json` lists `NOTICE` in `files`, but the repo has no `NOTICE` file yet: one must be added that carries the library's attribution (`node_modules/@unsurf/cs-movement/NOTICE`), and the library's Apache-2.0 `LICENSE` text must ship next to GLOSS's own MIT `LICENSE`.

## Not verified

- Human-reachable speeds. The bhop numbers are a scripted perfect strafe; real players will be lower.
- Surf gain on long descending ramps. The tests hold a player on a ramp for 1 s while strafing into it, which proves speed is kept, not how fast it grows on a long drop.
- The 87.1 deg upper surf limit is read from source (`normal.y > 0.05` in `TryPlayerMove.js`), not measured.
- Behaviour at tick rates other than 64 Hz.
