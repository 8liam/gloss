# Level: the-cloud

Chapter 5, the finale. Source: `src/levels/the-cloud/`. Tuning: `the-cloud.config.ts`.

## Concept

The network is a real cloud parked over the bay, and this is the inside of it. You start on its sunlit top, a wide cumulus shelf, and climb two puffs and a server rack into the server space. From the lobby the floor falls away in three glass surf drops. Between them Clarity has already flattened the bridges and the rack aisle, and its drones wait beside every landing. Run it fast and the floors shine again behind you. At the bottom is a quiet glass hall with the original servers, where Pip confesses at the door and Ada and Plain hand you the decision. A glass lift on the north wall goes home to Lagoon Key.

Footprint: x -2000 to 12800, z -1350 to 800 (about 14800u by 2150u), y -640 to 896. Sky preset `cloud-interior`, gloss field `mixed`.

## Top-down map

North (+Z) is up, the run goes east (+X). Not to scale; numbers are x in units.

```
   -2000        -200       1400  1900 2300 2364            4400                 6800             9200              11400       12800
     |  cloud shelf y0      | puff | puff|T|   lobby deck y896   |   bridge 1 y384 |  rack aisle y-128|  bridge 3 y-640 |  server hall y-640  |
     |                      |  y64 | y128|o|   [racks]  e  fl    |  fN . . . . . . |  fN [racks] . .  |  fN . .          |   [ ]lift      |SRV|
     |        S > > > > > > | >  > | > > |w|  > > > > > > > > > > \surf1/ > > > > > \surf2/ > > > > > \surf3/ > > > > F | P | > > A         |SRV|
     |                      |      |     |e|                     |  fS . . . . . . |  fS [racks] . .  |  fS . .          |       P        |SRV|
     |       (shelf return) +------+-----+r|  K < < < < < < < < <|<- packet gate (z -1100)
     |                                     |                     |
     |  island y128 W  <=gap=  packets y864..640  < < < < < < < < <
```

- `S` spawn and `tc-gauntlet` start gate. `T` tower with the ladder on its west face. `K` packet-stream start gate and `cp-packets`.
- `W` the `cloud-interior` wallpaper on the photo island. `F` gauntlet finish gate. `P` `tc-server-hall` (Pip's confession) at the hall door.
- `A` and `P` in the hall: `npc-council-ada` and `npc-council-plain`. `e` `npc-echo`. `SRV` the original servers.
- `fN`, `fS`: flanking Flatteners. `fl`: the lobby sentry. Front chasers run up the north lane of bridge 1 and the south lane of the aisle.

## The fast line, beat by beat

`tc-gauntlet` is the area's fast line (`kind: 'fast-line'`, par 150 s). It runs from the spawn to the finish gate, so `tc-ascent` always comes before the finish, as the main quest wants.

1. Shelf. Jump released from the spawn; run 1500u east at run speed.
2. Puff 1 and puff 2. Each face is 64u: a standing jump (56.8u) bonks, a crouch-jump (74.8u) clears. Takeoffs are 100u before each face.
3. Rack ladder. 768u of maintenance ladder up the first server rack, about 4 s at 200 u/s. Over the top you cross `tc-ascent` and `cp-lobby`.
4. Lobby. Hop again. 1900u of glass deck to build bhop speed, about 600 u/s at the edge.
5. Surf 1, a 60-degree glass ramp facing south, 512u of drop. The exit is ballistic: you fly most of bridge 1 and land near its far end at about 650 u/s.
6. Bridge 1 (flattened). A few hops, then off the edge onto surf 2, which faces north.
7. Rack aisle (flattened), between two rows of racks with their screens facing in. Surf 3 faces south again.
8. Bridge 3 (flattened). Land at about 800 u/s and cross the finish gate at x 11300. Past it the walkthrough lets go of jump and slides into the hall through the confession trigger.

Autopilot result: 30.2 s against par 150 s, top speed 802 u/s, no respawns, no Flattener touches, 100% of the flattened floors repainted. The flattened strip down each floor is 240u wide inside a 512u floor, so one fast pass clears it all and the Fork ending stays in reach.

## Skills

| Skill | Where | How it is tested |
| --- | --- | --- |
| crouch-jump | Puffs 1 and 2, 64u faces | Only a crouch-jump clears 64u. The fast line fires both hints. |
| ladder | Rack tower, 768u | The only way into the lobby. |
| bhop | Lobby run-up, every floor, the packet stream | Speed for the surf entries, and the packet gate below. |
| surf | Three 60-degree ramps, alternating sides | The main quest's skill. Each ramp drops 512u and hands you more speed. |
| speed / gloss | Flattened bridges and aisle | The main quest needs 50% restored before Pip's confession counts; Fork needs 100%. |

### Packet stream (bhop gate, `tc-cloud-interior-packets`, par 25 s)

From the lobby's south side, eight floating data packets step down 32u each toward the west. Their seams are 24u, narrower than the 32u hull, so a hop can never fall through one. The last packet ends at a 560u gap with a 512u drop to the holiday-photo island.

- On foot: the best running jump, from the very edge with air-strafing all the way down, lands about 495u out and falls into the stream's kill trigger. `tc-cloud-interior-packets` tests exactly this run and asserts it fails.
- Bhop: a chain leaves the stream near 700 u/s. From anywhere on the last packet it lands about 580u out or more (derived from the 1.57 s fall, not tested). The autopilot's takeoff lands 1155u out.

The wallpaper floats just past the finish gate. The island sits 128u above the shelf, so the way back is a drop, never a climb. Autopilot: 9.25 s against par 25 s.

## Flatteners

Flatteners hunt at speeds below what you carry on each section, so a syncer at speed outruns them and a syncer who stops is caught.

- Flankers: two per floor, 520u out to each side at hop height (hunt 380 u/s, aggro 600). They reach the middle of the floor, so stopping after a surf gets you touched. A test stands still on bridge 1 and expects a touch.
- Front chasers: one on bridge 1 and one in the rack aisle. Each trails up a side lane from behind the ramp toward the far end (hunt 560 u/s, aggro 460). This stands in for a moving flatten front.
- Lobby sentry: patrols the north side of the lobby, away from the line (hunt 260 u/s, aggro 300). It catches anyone loitering by the racks.
- Bridge 3: its flankers keep to the first 400u with a short aggro (400), so any chase ends 600u out, well before the hall. The hall has no Flatteners: a test stands there 60 s and nothing hunts.

Sim limit: the sim has no moving flatten front. Flatteners patrol splines on a clock from level start, so the chasers are only "behind you" when you arrive on schedule. A real front that follows the player and flattens the gloss field behind them needs a sim feature: a front entity, or a Flattener mode that tracks the player's progress along a route spline.

## Pars

- `tc-gauntlet`, 150 s (contract). The autopilot runs it in 30.2 s. A first-time player climbs carefully, misses a crouch-jump or two and comes off a ramp early. Par leaves room for that and for a respawn at a bridge checkpoint.
- `tc-cloud-interior-packets`, 25 s (contract). The autopilot runs it in 9.25 s. Par matters less than the gap here: nobody reaches the island without bhop speed.

## Walkthrough

`the-cloud.walkthrough.ts`, all legs driven in one sim by the test `tests/unit/levels/the-cloud.walkthrough.test.ts`.

| Leg | Spline | Kind | Autopilot time | Limit |
| --- | --- | --- | --- | --- |
| `tc-packet-stream` | `wt-packets` | optional | 32.1 s | 90 s |
| `tc-climb` | `wt-ascent` | required | 14.6 s | 40 s |
| `tc-run-the-gauntlet` | `wt-gauntlet` | required, then interact `npc-council-ada` and choose `final-choice` (`from-playthrough`) | 15.1 s | 60 s |
| (after the ending) `tc-lift-home` | `wt-exit` | driven by the test only | 2.8 s | 20 s |

The final choice ends the game, and the playthrough driver stops there, so the walk to the lift is not a walkthrough leg. The walkthrough test drives `wt-exit` after the choice to prove the exit is reachable from the council.

The packet stream runs first. It is a round trip from the spawn, up the climb, across the stream and back down to the shelf, so its return never crosses the start of another leg. The test runs the main legs alone and all legs together, with a `StoryRuntime` on the same bus and a save that has just finished chapter 4. Each time it checks:

- the beats come in story order: `tc-ascent`, `tc-gauntlet` finished, `tc-server-hall`, then `area/exited` to lagoon-key,
- 50% is restored before the confession and 100% before the choice,
- `main-the-cloud` completes and the chosen ending is reached (and `tc-wallpaper-cloud-interior` in the full run),
- no leg respawns or touches a Flattener.

## Composition and references

- ref-38 (clouds from above): the shelf and the cloud banks under every floor. The puffs are a solid slab wrapped in render-only bulges, so the silhouette reads as cumulus.
- ref-41 (clear sky gradient): the sunlit top of the climb, before you go inside.
- ref-39 (server room): rack rows along the lobby's north wall, both sides of the aisle and the hall. Their screen strips face the line.
- ref-40 (blue fibre tips): data cores glowing under each packet, and data-orb props over the drops.
- Glass, chrome and glossy plastic are for things you touch: ramps, bridges, the lift and the original servers. Cloud is the ground. Wayfinding is a trail of `bubble-trail` props floating 96u over every stretch of the fast line and the packet stream. Nothing in the area copies Mirror's Edge or any real place.
