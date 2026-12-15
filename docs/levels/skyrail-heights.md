# Level notes: skyrail-heights

Chapter 2. The maglev is down, so the rooftops are the line. Wren runs west to east across the Heights at 16:30 golden hour: off the arrival station, down two glass office roofs, across a rooftop garden and two water tanks, up a service tower onto the maglev deck beside the stalled train, and off its east end onto the antenna farm and the turbine plaza. Clarity reached the east end first, so the last third of the run starts flat and gets repainted by speed.

Data: `src/levels/skyrail-heights/`. Tests: `tests/unit/levels/skyrail-heights.routes.test.ts` and `tests/unit/levels/skyrail-heights.walkthrough.test.ts`.

## Size

About 12,900u west to east (x -640 to 12,288) and 5,100u north to south (z -2,400 to 2,720) at the east end, where the side content hangs off the two east roofs. The bubble trail itself is about 12,000u of line. Every roof on the line is a solid building down to the street; there is no street, so a missed gap falls to the kill plane (y 200) and respawns at the last checkpoint.

## Top-down map

X runs left to right (west to east), Z runs up the page (north). Not to scale across Z.

```
  z (north up)        x: west to east
  2700                                                                [turbine hub] wallpaper
  1700                                                                [landing roof]
   900                                     vent pad > v1 > v2 > v3 > v4 > [plaza]  grower
   320                       [== stalled train, north track ==]  flattener
   800                                                                         [plaza]  exit
     0  S=>O1=>O2=>G=>T1>T2 L|========== maglev deck ==========|>[ farm ]=>[ plaza #\F ]
  -300                                   sprint platform, Dash   mast A   ramp<  commuter Plain
  -900                                   sprint tower  [ koi towers ]  lobe  Mika
 -1150                                   (ladder)      [   |deck|   ] lift shaft  relay roof 2
 -1500                                   [   koi return roof     ]
 -2100                                                                       relay roof 3

  S station (west exit behind spawn)  O1, O2 glass offices  G garden  T1, T2 tanks
  L west tower ladder  A antenna mast (ladder)  # plaza fountain (line bends south round it)
  F finish  exit: east area exit, north-east corner of the plaza
```

## The fast line, beat by beat

The bubble trail (`sh-bubble-trail`, kind `fast-line`, par 120s) is the main quest's route.

1. Station roof (y 1536). Spawn faces east. The west area exit sits behind the spawn.
2. Station to glass office 1: 160u gap, 160u drop. Wren reaches about 430 u/s by the edge from a standing start, enough at any hop phase.
3. Glass offices 1 and 2 (y 1376, 1216), then the rooftop garden (y 1056): 176u and 192u gaps, 160u drops each. Speed climbs past 500 u/s; the garden beds and the pergola sit off the line.
4. Water tanks 1 and 2 (y 928, 832): 160u and 128u gaps, smaller drops. The line stops hopping on tank 2 (`release-jump`) so Wren reaches the ladder at run speed.
5. West service tower ladder: 512u climb at 200 u/s onto the maglev deck (y 1344). Hops resume at the top (`hold-jump`).
6. Maglev deck: a 3,100u straight beside the stalled train on the north track. This is where the line gets fast (about 800 u/s by the end).
7. Off the deck's east end onto the antenna farm (192u gap, 192u drop), then onto the turbine plaza (128u gap, 128u drop). A strip 256u to 384u wide along the line on both roofs and the deck's east end starts flat; the line paints it back.
8. The plaza fountain (solid, 160u tall, x 11,620 to 11,740, z -40 to 200) stands on the old straight line. The line bends south round it (apex z -200) and back north into the finish. `sh-arrival` spans the plaza across the bend, from the fountain's west face to 144u short of the finish: arriving at Plain's plaza at the end of the run.
9. Finish in front of Plain's broadcast screen. A fast finish carries Wren east and then south toward Plain, so the east area exit sits in the plaza's north-east corner (z 640 to 960), clear of that runout.

`main-skyrail-run` takes its objectives in order: reach `sh-arrival`, finish the bubble trail, restore 60%, talk to Plain. So `sh-arrival` has to fire before the finish gate (128u round the last point), not past it. The routes test checks it fires after the plaza checkpoint and before `route/finished`.

### Gap sizing

The autopilot, like a player holding jump, never chooses where a hop starts. A hop that leaves a roof can start anywhere in the last hop length before the edge. So each gap is sized for the worst phase: the extra airtime from the drop to the next roof, times the speed the line carries there, plus 32u of hull overlap. For a 160u drop that is 0.358s of extra airtime, so a 176u gap is safe from about 400 u/s up. Equal-height gaps were tried first and failed at the first gap: a hop that peaks over the gap lands short and hits the next wall.

## Skills

| Skill | Where | How it is taught or tested |
| --- | --- | --- |
| route | Bubble trail, turbine line | Bubble-trail columns and gloss streaks (decor tagged `bubble-trail` and `route`) mark every roof. The turbine line is the only path to the hub: two ramps and a landing roof. |
| bhop | Every gap, rooftop relay, mood-meter vents | Gaps grow with the speed the line carries into them. The relay is "three roofs, two gaps": 144u and 160u gaps with 160u drops. |
| speed | Maglev deck, maglev sprint | The longest straight in the game so far. Dash's sprint runs it end to end, east to west. |
| ladder | West service tower, antenna mast, sprint tower | The main line's ladder teaches it. The antenna boost is a 768u climb with the orb. |
| air-strafe | Koi pond | See the koi gate below. |

### Skill gates

- Koi pond (`sh-gradient-koi-ledge`, air-strafe). The deck (y 384) sits in a notch in the south side of a row of 2,048u glass towers, so it is open only to the south. The plaza lobe is north-east of the notch. The jump leaves the lobe heading south-west, passes south of the east tower's corner, and has to turn back north into the notch: more than a right angle of bend. A straight jump hits the tower. Sliding along the towers' south face carries Wren west, never north. The relay lift shaft screens the notch from relay roof 2, the towers hide it from the farm, and the koi-return roof (y 256) is 128u below the deck. The routes test fires straight, unstrafed jumps from eight spots round the towers (lobe, plaza edge, both relay roofs, the sprint tower top, the farm edge) at 36 headings and three speeds up to 700 u/s, and checks none reaches the trigger. A positive control runs the hooked line and checks it does. A wider scratch sweep (42,840 probes, 300 to 800 u/s, every 4 degrees) found no straight line either. The fish is on the deck past the trigger.
- Mood-meter vents (`sh-mood-meter-vents`, bhop, par 20s). Four vent caps step down 24u each from the farm's north pad to the plaza, 48u apart. A Flattener patrols beside them and hunts at 320 u/s: faster than run speed (250), slower than a hop chain. The routes test walks the vents and checks the walker gets a second strike and is sent back. The gadget is just past the finish on the plaza, 64u up (mid-hop height), so a hop chain through it collects it.
- Turbine sunset line (`sh-turbine-sunset-line`, route, par 45s). The ramps are the only way onto the hub. The wallpaper is past the finish gate.

The vents and the turbine line are soft gates in one respect: par is the story's, and it is loose enough that a slow but correct line also finishes. The vents rely on the Flattener, not the par.

## Side content

All side content hangs off the antenna farm (y 1152) and the turbine plaza (y 1024), so the walkthrough chains it without backtracking up the line. Going down is free (drop off an edge). Going up uses the farm ramp, the antenna ladder or the sprint tower ladder.

| Quest | Giver (entity) | Line | Par | Autopilot |
| --- | --- | --- | --- | --- |
| `main-skyrail-run` | Ada (no NPC here) | bubble trail | 120s | 25.73s |
| `sh-rooftop-relay` | `npc-commuter` | plaza, relay roofs 2 and 3, return ramps | 55s | 3.47s |
| `sh-antenna-boost` | `npc-ada-antenna` | farm, mast ladder, dropoff on top | 70s | 6.27s |
| `sh-wallpaper-turbine-sunset` | `npc-tomato-grower` | turbine line | 45s | 4.39s |
| `sh-gadget-mood-meter` | Pip | vents | 20s | 3.02s |
| `sh-trial-maglev-sprint` | `npc-dash-skyrail` | sprint platform to the west tower top | 12s, Dash ghost 9s | 6.53s |
| `fish-gradient-koi` | `npc-mika-koi` | plaza lobe, hook round the tower corner, deck | none | gate holds |

Plain's broadcast screen (`npc-plain-screen`) stands at the finish. The walkthrough talks to it after the run, once the run has repainted the flattened roofs past 75% (the main quest asks for 60; `area/restored` fires at 75).

## Flatteners

Four, each on a patrol that keeps it off the line until something slows down:

- `flattener-rail`: beside the east end of the maglev deck, 160u south of the line (just off the deck's south edge). Hunting speed 260, hunt radius 220, so its aggro covers the z = 0 line with about 50u to spare. The main line and the sprint pass it at hop speed and it never touches them. A runner who stops on the deck gets found: the routes test stands still at `cp-rail-east` and checks the rail Flattener touches Wren.
- `flattener-farm`: a loop on the north half of the antenna farm. Hunting speed 300.
- `flattener-plaza`: a short beat across the plaza's middle, north of the line. Hunting speed 300.
- `flattener-vents`: beside the vent caps. Hunting speed 320. This one is the vents' bhop gate.

Every NPC stands at least 410u from a patrol line, beyond every hunt radius (220u to 280u), so talking is safe and stopping elsewhere is not. The routes and walkthrough tests assert no respawns, and the fast-line test asserts no Flattener touch, so a Flattener moved onto the line fails CI.

## Walkthrough and exit

The walkthrough (`skyrail-heights.walkthrough.ts`) runs the main run and Plain's broadcast as required legs, then the side content in story order. The last optional leg, `sprint-return`, runs from the west tower top back east to Plain, so required-only and full runs both end at Plain. From there the `exit-lagoon-key` spline walks north up the plaza's east side into `sh-exit-east`.

Leg ends use the playthrough driver's gate: inside 128u (XZ) and 128u (height) of the spline's last point. That is wider than the item radius (48u) and the orb dropoff radius (64u). So a leg that collects on the way carries on in a straight line to a runout point more than 128u past the item or dropoff, and the next connector starts there. Connectors that follow an NPC talk start at the NPC, where the driver's walk-up leaves Wren. The `maglev-sprint` leg starts beside Dash outside the sprint's start gate (the timer must not run during the talk) and releases jump for the last stretch of deck, so Wren can stop on the tower top.

`skyrail-heights.walkthrough.test.ts` checks it twice:

- In one `GameSim`, every leg with the driver's end gate and walk-ups, plus the story events the area needs.
- Through `GameSession` and `PlaythroughDriver` from a save at chapter 2: the required legs complete `main-skyrail-run`, the full walkthrough completes every Skyrail quest, and both then walk `exit-lagoon-key` and emit `area/exited` to `lagoon-key`. The hub has no level on this branch yet, so the fixture course stands in for it.

## Par rationale

The story fixes the bubble trail (120s), relay (55s), antenna (70s), turbine line (45s) and vents (20s) pars. They are generous on purpose: the chapter teaches a long route, and par only sets medals. The autopilot finishes each in under a quarter of par. The level sets the maglev sprint par: 12s for the quest, about twice the autopilot's 6.5s, with Dash's ghost at 9s. The routes test asserts every route and delivery finishes under 75% of par.

## Wayfinding and look

Sky preset `golden-hour`. Wayfinding is bubbles and gloss streaks only: columns of small glass cubes rising over each roof on the line (`bubble-trail`, `route`) and glossy stripes along the roof tops (`route`). There are no red highlights anywhere. Materials: glass for the station and office roofs and the koi towers, concrete for the garden roof, the deck and the service towers, metal for the tanks and the antenna, glossy plastic for the train, ramps and turbine. Landmarks are tagged `landmark`, and each machine has a `sound` entity: station chime, tank gurgle, the maglev's B-flat hum, the antenna, the turbine, Plain's broadcast and the vents.

## Asset ids

The browser maps each id to a procedural prop or synth sound in `src/lib/assets/asset-catalogue.config.ts`.

Props: none.

Sounds: `sh-station-chime`, `sh-tank-gurgle`, `sh-maglev-hum-b-flat`, `sh-antenna-buzz`, `sh-turbine-whir`, `sh-plain-broadcast`, `sh-vent-hum`.

## Moodboard

- ref-18 (glass tower reflection): the curtain-wall glass of the office roofs and the two koi towers.
- ref-16 (maglev train): the long white-and-blue body of the stalled train, kept as one unbroken silhouette beside the deck.
- ref-17 (glass terminal and viaduct at dusk): the station's massing and the deck on pylons.
- ref-19 (rooftop garden): the garden roof, its beds and pergola, and the tomato grower's planter.

Nothing copies a real place, logo or product.

## Known limits

- The routes test still checks `beatGhost` against the autopilot's own sprint relabelled with Dash's 9s. The GameSession walkthrough test races the session's generated Dash ghost instead.
- `area/restored` fires only at 25, 50, 75 and 100, so the main quest's 60% restore objective completes at the 75% event. The walkthrough checks the run reaches it.
- The sprint-tower ladder is 1,088u tall. The autopilot lets go of it about 190u below the top, falls back to the koi-return roof and climbs again, so the `dash` leg takes about 24s with no respawn. A player is unaffected.
- The two turbine ramps stop 4u short of, and 1u below, the roof they meet. A high end flush with the roof's face froze a hull crossing the seam.
- Visuals are unverified: the renderer is not merged.
