# Level: the-cloud

Chapter 5, the finale. Source: `src/levels/the-cloud/`. Tuning: `the-cloud.config.ts`.

## Concept

The network is a real cloud parked over the bay, and this is the inside of it. You start on its sunlit top, a wide cumulus shelf, and climb two puffs and a server rack into the server space. From the lobby the floor falls away in three glass surf drops. Between them Clarity has already flattened the bridges and the rack aisle, and its drones wait beside and across every landing. Every floor asks for a line: a weave of server towers, then a giant tower whose doorway is a shortcut, then a cloud arch with the original servers glowing at the end of the bridge. Run it fast and the floors shine again behind you. At the bottom is a quiet glass hall with the original servers, where Pip confesses at the door and Ada and Plain hand you the decision. A glass lift on the north wall goes home to Lagoon Key.

Footprint: x -2000 to 15800, z -1350 to 800 (about 17800u by 2150u), floors from y -864 to 896, the giant tower's top at y 2400. Sky preset `cloud-interior`, gloss field `mixed`. Layout constants (lobby height and edge, packet lane, hall start and floor, tower and weave sizes) live in `the-cloud.config.ts`.

## Top-down map

North (+Z) is up, the run goes east (+X). Not to scale; numbers are x in units, `y` is floor height.

```
x:  -2000       -200 1400 1900 2300      4400    5300      7200      8600    9500        10800 11200 11400   12200   13100      13850     14400         15800
     | shelf y0   |puff|puff| T | lobby y896 |s1| bridge 1  | low y288 |s2|  aisle y-224 | GIANT |   | low  |s3| bridge 3 y-864     | hall y-864    |
     |            |y64 |y128| o |  e    fl   |  | y384  fN  |   fN     |  |  fN  [racks] | TOWER |   | -352 |  |  fN        arch   |     [lift] SRV|
     | S > > > > >|> > |> > | w | > > > > > >|\ |  >   x  > v  > A      |\ | >  x  > > > >[door ]> > v > > >|\ | >  x  > > (  ) > F P   > A    SRV|
     |            |    |    | e |            |  |       fS  |      B > |  |  fS  [racks] |=======|   |      |  |  fS        arch   |        P   SRV|
     |                           K < < <                                         (======= is the side bay, a balcony round the giant tower)
     |  W island y128  <== 800u gap ==  packets y864..640, stepping west from the lobby's south side
```

- `S` spawn and `tc-gauntlet` start gate. `T` tower with the ladder on its west face. `K` packet-stream start gate and `cp-packets`.
- `s1`, `s2`, `s3` the surf ramps. `v` a step down (96u on bridge 1, 128u in the aisle). `A`, `B` the weave towers. `[door]` the giant tower's doorway; `=======` the side bay round its south side.
- `W` the `cloud-interior` wallpaper on the photo island. `F` gauntlet finish gate. `P` at the hall door: `tc-server-hall` (Pip's confession). `A` and `P` in the hall: `npc-council-ada` and `npc-council-plain`. `e` `npc-echo`. `SRV` the original servers.
- `fN`, `fS`: flanking Flatteners. `x`: crossers. `fl`: the lobby sentry. Front chasers run up the north lane of bridge 1 and the south lane of the aisle.

## The fast line, beat by beat

`tc-gauntlet` is the area's fast line (`kind: 'fast-line'`, par 150 s). It runs from the spawn to the finish gate, so `tc-ascent` always comes before the finish, as the main quest wants.

1. Shelf. Jump released from the spawn; run 1500u east at run speed.
2. Puff 1 and puff 2. Each face is 64u: a standing jump (56.8u) bonks, a crouch-jump (74.8u) clears. Takeoffs are 100u before each face.
3. Rack ladder. 768u of maintenance ladder up the first server rack, about 4 s at 200 u/s. Over the top you cross `tc-ascent` and `cp-lobby`.
4. Lobby. Hop again. 1900u of glass deck to build bhop speed, about 600 u/s at the edge. Ahead, past the drop, the beacon over the original servers stands up out of the cloud floor 10000u away: that is where you are going.
5. Surf 1, a 60-degree glass ramp facing south, 512u of drop. The exit is ballistic: you fly over the crosser and land about 780u along bridge 1 at about 630 u/s.
6. Bridge 1 steps down 96u onto its lower half, where two server towers stand on the centre line. The line goes north of tower A and south of tower B, then straightens for surf 2. Cutting tight saves a few frames; clipping a tower corner kills the run's speed.
7. Surf 2 faces north. You land in the rack aisle at about 830 u/s, racks on both sides with their screens facing in.
8. The giant server tower stands across the aisle from rack to rack, the tallest thing in the Cloud. Its doorway is 64u wide and 160u tall, dead straight on the line: the shortcut. With a 32u hull there is 16u of slack each side. Come at it off the line and you hit the tower's face instead: an autopilot entry 40u off centre slams it, stalls, and the aisle's front chaser lands two strikes, a respawn and 8.1 s lost. The side bay, a glass balcony round the tower's south side outside the racks, is the safe way, but it doglegs 350u out and back: 0.7 s slower for the autopilot. The fast line takes the doorway. Past the tower the aisle steps down 128u.
9. Surf 3 faces south again. You fly under the cloud arch onto bridge 3 at about 900 u/s, with the original servers glowing straight ahead, and cross the finish gate 100u short of the hall. Past it the walkthrough lets go of jump and slides into the hall through the confession trigger.

Autopilot result: 33.3 s against par 150 s, top speed 929 u/s, no respawns, no Flattener touches at any of seven start phases, 100% of the flattened floors repainted. The flattened strip down each floor is 240u wide and cut into 200u pieces that follow the line through the weave, so one fast pass clears it all and the Fork ending stays in reach. The strip on bridge 3 stops at the finish gate.

## Skills

| Skill | Where | How it is tested |
| --- | --- | --- |
| crouch-jump | Puffs 1 and 2, 64u faces | Only a crouch-jump clears 64u. The fast line fires both hints. |
| ladder | Rack tower, 768u | The only way into the lobby. |
| bhop | Lobby run-up, every floor, the packet stream | Speed for the surf entries, and the packet gate below. |
| surf | Three 60-degree ramps, alternating sides | The main quest's skill. Each ramp drops 512u and hands you more speed. |
| speed / gloss | Flattened bridges and aisle | The main quest needs 50% restored before Pip's confession counts; Fork needs 100%. |

### Packet stream (bhop gate, `tc-cloud-interior-packets`, par 25 s)

From the lobby's south side, eight floating data packets step down 32u each toward the west. Their seams are 24u, narrower than the 32u hull, so a hop can never fall through one. The last packet ends at an 800u gap with a 512u drop to the holiday-photo island. The fall takes about 1.57 s.

- On foot: the best running jump, from the very edge with air-strafing all the way down, lands about 495u out and falls into the stream's kill trigger. A test runs exactly this and asserts it fails.
- Mid speed: a test stands Wren on the lip of the last packet running west at 400 u/s, hops, and lets the autopilot air-strafe all the way down. Measured: 691u out by the time the feet drop below the island top, 109u short. It respawns at `cp-packets`. The test asserts at least 64u to spare.
- Bhop: a chain leaves the stream near 770 u/s. Measured by a test: the autopilot leaves from the lip and lands 1155u past it, a 1132u jump. That is more than the gap plus the packet's 256u length, so a bhop clears from anywhere on the last packet. The test asserts both.

The wallpaper floats just past the finish gate. The island sits 128u above the shelf, so the way back is a drop, never a climb. Autopilot: 9.25 s against par 25 s.

## Flatteners

Flatteners hunt at speeds below what you carry on each section, so a syncer at speed outruns them and a syncer who stops is caught.

- Flankers: two per landing floor, 520u out to each side at hop height (hunt 380 u/s, aggro 600). Their patrols run on down the step below each floor. They reach the middle of the floor, so stopping after a surf gets you touched. A test stands still on bridge 1 and expects a touch.
- Crossers: one per landing floor, sweeping 160u either side of the line, 650u past the floor's start (hunt 360 u/s, aggro 200). That is just ahead of where a 400 u/s surf exit comes down, so a half-speed or bad landing runs into one. A full-speed exit is still in the air over it and lands past it: the crosser may turn to hunt, but it cannot catch 600 u/s. A test caps the autopilot at 400 u/s and starts it at seven patrol phases: every run is touched by a crosser, and every run still finishes, because the crosser hunts slower than 400 and is shaken off after one strike. The same seven phases at full speed get no touch.
- Front chasers: one on bridge 1 and one in the rack aisle. Each trails up a side lane from behind the ramp toward the far end (hunt 560 u/s, aggro 460). This stands in for a moving flatten front.
- Lobby sentry: patrols the north side of the lobby, away from the line (hunt 260 u/s, aggro 300). It catches anyone loitering by the racks.
- Bridge 3: its flankers keep to the first 400u with a short aggro (400), and its crosser is 1000u from the hall, so any chase ends well before the hall. The hall has no Flatteners: a test stands there 60 s and nothing hunts.

Sim limit: the sim has no moving flatten front. Flatteners patrol splines on a clock from level start, so the chasers are only "behind you" when you arrive on schedule. A real front that follows the player and flattens the gloss field behind them needs a sim feature: a front entity, or a Flattener mode that tracks the player's progress along a route spline.

## Pars

- `tc-gauntlet`, 150 s (contract). The autopilot runs it in 33.3 s. A first-time player climbs carefully, misses a crouch-jump or two and comes off a ramp early. Par leaves room for that and for a respawn at a bridge checkpoint.
- `tc-cloud-interior-packets`, 25 s (contract). The autopilot runs it in 9.25 s. Par matters less than the gap here: nobody reaches the island without bhop speed.

## Walkthrough

`the-cloud.walkthrough.ts`, all legs driven in one sim by the test `tests/unit/levels/the-cloud.walkthrough.test.ts`.

| Leg | Spline | Kind | Autopilot time | Limit |
| --- | --- | --- | --- | --- |
| `tc-packet-stream` | `wt-packets` | optional | 32.1 s | 90 s |
| `tc-climb` | `wt-ascent` | required | 15.8 s (14.6 s after the packet trip) | 40 s |
| `tc-run-the-gauntlet` | `wt-gauntlet` | required, then interact `npc-council-ada` and choose `final-choice` (`from-playthrough`) | 18.3 s | 60 s |
| (after the ending) `tc-lift-home` | `exit-lagoon-key` | driven by the test only | 2.0 s | 20 s |

The final choice ends the game, and the playthrough driver stops there, so the walk to the lift is not a walkthrough leg. `exit-lagoon-key` is the spline the driver walks when it leaves an area (`docs/game-session.md`, "Leaving an area"). It starts beside Ada, where the interact step leaves you, and ends in `tc-lift-home`. The walkthrough test drives it after the choice, with the driver's own start tolerances (128u across, 64u up or down), to prove the exit is reachable from the council.

Pip's confession runs through the real path. `tc-server-hall` is an event trigger with `talk:pip-confession`. `GameSim` emits `trigger/entered` with that event, and `StoryRuntime` starts the dialogue from it. `wt-gauntlet` runs through the trigger on its way to the council. The walkthrough test asserts the dialogue starts and ends after the trigger, with no hand-sent talk event.

The packet stream runs first. It is a round trip from the spawn, up the climb, across the stream and back down to the spawn point, so the climb leg starts where it ends. The test runs the main legs alone and all legs together, with a `StoryRuntime` on the same bus and a save that has just finished chapter 4. Each time it checks:

- the beats come in story order: `tc-ascent`, `tc-gauntlet` finished, `tc-server-hall`, then `area/exited` to lagoon-key,
- 50% is restored before the confession and 100% before the choice,
- `main-the-cloud` completes and the chosen ending is reached (and `tc-wallpaper-cloud-interior` in the full run),
- no leg respawns or touches a Flattener.

## Composition and references

- ref-38 (clouds from above): the shelf and the cloud banks under every floor. The puffs are a solid slab wrapped in render-only bulges, so the silhouette reads as cumulus.
- ref-41 (clear sky gradient): the sunlit top of the climb, before you go inside.
- ref-39 (server room): rack rows along the lobby's north wall, both sides of the aisle and the hall. Their screen strips face the line. The weave towers and the giant tower are the same racks scaled up into architecture.
- Landmark silhouettes, in the order you see them: the beacon over the original servers (visible from the lobby edge), the two weave towers, the giant server tower with its lit doorway, the cloud arch over bridge 3, and the original servers' chrome wall.
- ref-40 (blue fibre tips): data cores glowing under each packet, and data-orb props over the drops.
- Glass, chrome and glossy plastic are for things you touch: ramps, bridges, the lift and the original servers. Cloud is the ground. Wayfinding is a trail of `bubble-trail` props floating 96u over every stretch of the fast line and the packet stream. Nothing in the area copies Mirror's Edge or any real place.

## Asset ids

Every id the renderer and audio need for this area, from the parsed level.

| Kind | Ids |
| --- | --- |
| Props (`propId`) | `bubble-trail`, `data-orb` |
| Sounds (`soundId`) | `clarity-front`, `cloud-wind`, `giant-tower-thrum`, `glass-lift`, `glass-ramp-hum`, `original-servers`, `packet-stream`, `server-hum`, `slideshow-chime` |
| Ambient (`ambientId`) | `tc-echoes` |
| Wallpaper (`wallpaperId`) | `cloud-interior` |
| Materials | `chrome`, `cloud`, `glass`, `glossy-plastic`, `metal`, `screen` |
| Sky | `cloud-interior` |
