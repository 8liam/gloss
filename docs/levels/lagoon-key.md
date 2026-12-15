# The lagoon-key level

Hub and tutorial. A white-sand island in a turquoise lagoon: a boardwalk from Wren's hut, low dunes, a grassy ridge with three wind turbines, a surf dune down the ridge's west flank, and the lighthouse on the north-west headland where the original servers live. Every chapter starts and ends here.

Source: `src/levels/lagoon-key/`. Tests: `tests/unit/levels/lagoon-key.routes.test.ts` (timed lines), `tests/unit/levels/lagoon-key.walkthrough.test.ts` (story playthrough in one sim) and `tests/unit/levels/lagoon-key.runner.test.ts` (the walkthrough and every pier exit through the real playthrough driver).

## Concept

The island teaches one skill per stretch, in the order the brief asks for: run, jump, bhop, air-strafe, ladder, surf. The fast line walks through all six in that order and ends at the lighthouse door, where Ada points at the grey skyline. Everything else on the island is a short loop off that line.

Size: the sand slab is 8192u east-west by 5888u north-south, and the piers reach out to 3600u either side of the centre line, so the area is about 8200 x 7200u. The open middle (the lagoon flats) is the speed space: long straights for bhop and wide bends for air-strafe.

Water follows the movement library's rules. The lagoon flats and shallows are `water` entities drawn 1u over solid sand, so Wren runs and hops across them. The open sea is a `water` trigger under the slab that respawns at the last checkpoint, with the kill plane at y -1024 behind it.

## Map

North is up (-Z). One character is about 256u across and 400u down. `F` marks the fast line.

```
 x: -4096                      0                         4096
    .....................................................|....   z -3600
    .   ~ ~ ~ sea ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~|N|~ ~ ~ ~ ~ ~ ~ ~ ~ .   N  north pier (ferry-north orb)
    .===============================================|=========   z -3072 shore
    .  ~ north shallows ~             p      FF. far beach   .   p  pier regular
    .   [A][L]<-door                          .  X  X  (Flatteners) X  Flattener patrols
    .   tank lighthouse  F               ######################  z -1800 ridge north face
    .            F                       #  T3      T1         #
    .         F     ~ lagoon flats ~     #W       T2           #  W  ridge west ladder
    .      F         ~ (water over  ~    #                     #
    .   F              sand)  ~     F<===S==F                  #  S  surf dune (60 deg)
    .F                       F F F       ######L###############  z 600, L ridge south ladder
    .                      (flats)               F
    .                   .-- dune loop ----.       F
    .          vents     |  ^  ^  ^  ^    |        F
    .   V V V           |  crests         |     F       (dock)  V  filter vents (64u ledges)
    .  H==boardwalk==ll FFFFFFFFFFFFFFFF  |  F            G      H  hut, spawn; ll driftwood logs
    .   Ada     Ada-bw  '---- Dash -------'               G  gate
    .===============================================|=========   z 2816 shore
    .            [sandbar]               s       e e e e e   .   s south pier, e exit piers
    ......................................................... .   z 3600
```

## The fast line, beat by beat

Route `lk-fast-line`, spline `fast-line`, par 45s. Autopilot time 34.05s.

1. **Run.** Spawn on the boardwalk outside Wren's hut, facing east. The line holds jump off (`release-jump` at point 0) so the first 1800u is a plain 250 u/s run on wood.
2. **Jump.** Two driftwood logs sit across the end of the boardwalk, 32u above the deck. That is above the 18u step and well under the 56u jump, so walking stops dead at the face (checked in a probe run) and one tap clears each. The autopilot jumps 60u before each (`jump` at points 1 and 2).
3. **Bhop.** Off the boardwalk the line hops (`hold-jump` at point 3) straight east over four dune crests. The crests are 48u high with 12-degree sides and a flat top, so landing on any part of them keeps the chain going.
4. **Air-strafe.** Past the last crest the line bends north-east in a wide arc toward the ridge. The bend is built from gentle points so the turn is a held strafe, not a stop.
5. **Ladder.** 900u before the ridge's south cliff the line stops hopping (`release-jump` at point 7) and settles to run speed, then climbs the 512u ladder (2.6s at 200 u/s). The checkpoint at the top is `cp-ridge-top`.
6. **Surf.** Hop again on the grass (`hold-jump` at point 11), run west to the ridge edge, and drop onto the surf dune: the fixture course's proven 60-degree ramp, mirrored to run west. It holds about 520 u/s for 2s with no input but the strafe into the face.
7. **The flats.** Off the ramp the line crosses the lagoon flats diagonally at 600 to 750 u/s, over water drawn on sand, to the lighthouse door. The door trigger (`lk-lighthouse-door`) plays `ada-clarity-news` for the story.

## How each skill is taught or tested

| Skill | Where | How it gates |
| --- | --- | --- |
| run | Boardwalk; guppy sandbar | The sandbar sits across a 128u channel of open sea. A standing jump covers about 55u (air acceleration from rest caps at 30 u/s); a running jump covers 220u. Only running gets there. |
| jump | Driftwood logs | 32u over the deck: above the step height, so walking can't cross. |
| crouch-jump | Three filter vents north of the boardwalk | Each vent is a 64u ledge inside a three-sided housing with 112u of headroom. 64u is above the 56.8u jump and below the 74.8u crouch-jump. |
| bhop | Dune crests; Dash's dune loop | The loop is 8200u around two radius-850u bends. Hopping keeps the 38s par easy; running all the way at 250 u/s takes about 33s and gets no ghost. |
| air-strafe | The bend to the ridge | A wide arc built from gentle points, held as a strafe. Nothing gates it. |
| hop | Kite chase | The two crest triggers are 240u-wide columns over two crests, offset 450u north-south, and start at y 130: above a hull standing on a crest, so only a hop reaches them. Air-strafe isn't needed. |
| ladder | Ridge ladders, turbines, lighthouse | Three turbine decks 640u up and the lighthouse gallery 1024u up have no other way on. The clock ledge is the gallery strip where the ladder tops out. |
| surf | Surf dune | 60 degrees, 1000u long. The one gentle surf before Aquarium Plaza teaches it properly. |
| route | Orb ferry | Two piers, one lighthouse, open ground between: pick the straight line across the flats instead of the boardwalk. |

Skill-gate collectibles sit past their gates: the confident clock sits on the gallery 90u west of where the ladder tops out; the glass guppy is 270u past the sandbar trigger.

## Flatteners

Two Flatteners (`flattener-far-beach-west`, `flattener-far-beach-east`) patrol closed loops on the far beach north of the ridge, at y 48. They are mild: speed 200 (below the 250 u/s run, so anyone still moving escapes) and aggro radius 320. The beach is open sand with nothing to do, so the only way to get caught is to stop there.

They are placed well clear of every authored line: the nearest is the turbine 3 approach on the ridge, about 1100u south and 470u higher. The walkthrough test fails if either one starts hunting.

The brief puts them in only after chapter 1. The sim has no chapter gate on entities, so the game session has to drop these two entities before chapter 1.

## Pars

| Route | Kind | Par | Autopilot | Why this par |
| --- | --- | --- | --- | --- |
| `lk-fast-line` | fast-line | 45s | 34.05s | This area's own par. The run-only boardwalk and the ladder cost about 10s on purpose; a human who hops the boardwalk beats it with room. |
| `lk-first-orb` | delivery | 60s (story) | 12.00s | Tutorial delivery. 6900u dock to lighthouse: a new player who runs the whole way still makes it. |
| `lk-ferry-north` | delivery | 40s (story) | 6.94s | 3300u from the north pier. |
| `lk-ferry-south` | delivery | 45s (story) | 11.36s | 5900u from the south pier, straight over the crests. |
| `lk-dune-loop` | time-trial | 38s (story) | 18.14s | The quest par is gentle. Dash's ghost should be recorded near 20s so beating it needs a clean chain. |

Delivery times count from pickup to dropoff, measured by `orb/delivered`. The delivery tests start standing on the pickup, so each time includes the run-up from rest.

## Walkthrough

`lagoon-key.walkthrough.ts`, 24 legs on `wt-*` splines. Three main legs finish `main-first-sync`: wake up with Ada at the hut, run to the dock gate and grab the orb, carry it to the lighthouse door. The 20 optional legs, in story order, are the lamp room (clock gadget, Ada offers the turbines), three turbines, three filters, the kite chase, Dash's loop, and the two-pier ferry with the chapter 1 guppy rescue between its two deliveries. The last leg, `to-piers`, is required: it runs from the lighthouse back through the dock gate, so the playthrough leaves the hub from the same spot whether or not it played the optional legs.

The playthrough driver stops driving a leg once the player is within 128u of its end, often still at speed, and the next leg must start within 128u of where it stopped. So legs that end at a dropoff, a pickup, a vent or a trigger aim past it, legs stop hopping (`release-jump`) a few hundred units out, and legs that end in the air (turbine decks, the kite landing, the vents) end with a short `wait` so the player lands. The deliveries use their own `wt-first-orb`, `wt-ferry-north` and `wt-ferry-south` copies of the route lines for this; the route splines and pars are untouched. Leg starts are set to where the driver actually stops, so if a leg changes, rerun `lagoon-key.runner.test.ts`.

NPC interact steps in the one-sim walkthrough test are checked by distance only (within 128u). The sim emits `interact` for `interact` entities, not for NPCs; the game session answers NPCs, which the runner test covers. The tests also check that the first orb is delivered before the door trigger fires, because `ada-clarity-news` only completes the main quest after the delivery.

### Leaving the hub

Each pier has a spline `exit-<area>`: from just south of the dock gate (where `to-piers` stops), across the sand to the pier's x, then straight down the pier into its area-exit trigger. The gaps between piers are open sea, so a straight line from the lighthouse would respawn. The runner test walks each one with the driver's own `travel`, starting where `to-piers` leaves the player. Autopilot times: aquarium-plaza 3.19s, skyrail-heights 2.64s, greenhouse-arcology 3.19s, media-district 3.95s, the-cloud 4.67s, all well inside the driver's 30s `travelSeconds`. The skyrail line runs over the first orb's pickup, so the player picks it up on the way out; leaving the area drops it.

### The guppy legs

`fish-glass-guppy` is a chapter 1 quest that needs `fish-chrome-clownfish` (Aquarium Plaza) first, but the walkthrough schema has no way to gate a leg on a chapter or quest: a leg is required or optional, and a fork playthrough runs every optional leg on every hub pass, the first one included. On that first pass Mika has nothing to offer (she only plays her idle line) and the leg still crosses the sandbar and picks up the guppy, because pickups have no quest gate. The story tolerates this: `collectible/found` adds the fish to the save with no quest active, and when the quest opens after chapter 1, the next pass's sandbar trigger starts it and the `collect` objective is met from the save, so it completes. The runner test checks both passes.

To skip the legs until they matter, the runner needs a gate on a leg, for example `requires: { questAvailable: 'fish-glass-guppy' }`, skipping the leg unless that quest is available or active. Mika's offer has no choice, so no `choose` step would be needed.

### Arrival

The level contract allows exactly one `spawn`, so returning from another area puts the player at the hut, not the dock. An arrival spawn at the dock would need a spawn tag (or per-source spawn) in the contract and the session.

## Landmarks and sounds

Each landmark machine has a `sound` entity: the three turbines (`turbine-hum`), the three filter vents (`filter-pump`), the lighthouse lamp, the hub aquarium bubbler, the maglev rail and the dock gate. The glass tank west of the lighthouse is the solid brush `hub-aquarium`, tagged `hub-aquarium`, with Mika (`npc-mika-tank`) at its south face. Rescued fish appear there.

Area exits are five piers off the dock, one per other area, each with its own gate silhouette: a glass arch for Aquarium Plaza, a tall chrome maglev pylon for Skyrail Heights, a foliage arch for Greenhouse Arcology, a wide screen frame for the Media District, and the tallest, a cloud-white column, for The Cloud. The game session decides which exits are open.

## Asset ids

The browser maps each id to a procedural prop or synth sound in `src/lib/assets/asset-catalogue.config.ts`.

Props: `dolphin`, `kite`, `crt-stack`, `orb-shelf`.

Sounds: `turbine-hum`, `filter-pump`, `lighthouse-lamp`, `aquarium-bubbler`, `maglev-hum`, `dock-gate-chime`, `surf-wash`.

## Moodboard refs

- ref-01 lagoon-turquoise-sand: the shallows as water drawn over sand, and the sand-to-turquoise edge along the shore.
- ref-03 dolphin-jump: three dolphin props in the open sea, off every line.
- ref-04 kites-beach-sky: kites over the dunes, high enough to read against the sky.
- ref-05 wind-turbines-hill: three turbines in a row on one ridge.
- ref-06 lighthouse-white: a white tower with stripes and a glass lamp room as the island's tallest silhouette.
- ref-07 palm-beach-tropical: palms at the hut, the dunes and the north shore.
- ref-08 clear-wave-shore: the shore line where the slab meets the sea.
- ref-41 sky-gradient-clear and ref-33 lens-flare-sun: sky preset `noon-bay`, with the sun in view over the flats (the style guide allows lens flare only here and in The Cloud).

## Not verified

- Human play. Every time above is the autopilot through real physics, not a person.
- The look. The renderer isn't merged yet; materials and silhouettes are chosen, not seen.
- Dash's ghost. No ghost data exists yet, so the `beat-ghost` objective of `lk-trial-dune-loop` can't complete until one is recorded. The ghost time above is a suggestion.
