# Aquarium Plaza

Chapter 1. The area that teaches surf.

## Concept

Aquarium Plaza is a public aquarium turned inside out: the tanks stand in the open, and their curved glass walls double as surf ramps. At seven this morning the plaza went flat. Wren steps off the ferry gangway into a glass hall, slides down into the shark pool, surfs out over it and comes back into the plaza at a run. A flat quarter in the north-west is where the Clarity update hit hardest. Flatteners patrol it, and Wren paints it back with speed.

The playable floor runs from x -800 to 8800 and z -1800 to 3400, so about 9600 by 5200 units. North is -z (yaw 0). Three zones:

- The hall and pool strip (z -1800 to -200). The arrival pier and glass tube sit 1024 units up. The shark pool is a sunken trench with water at y -512, crossed by surf ramps.
- The plaza (z -200 to 3400). The fountain, the water-drop kiosk, the jellyfish ring tank, the shark tank, Mika's filter bench and the cafe all sit here.
- The flat quarter (x -800 to 2400, z 600 to 3400). The gloss field is flat here, up to the south tank wall (z 3200) and around the south-east flat tank, and mixed everywhere else. Those tank tops stand 340 to 600 units up, out of any paint disc's reach, so they keep their shine. It holds the lifeguard tower, the flattened clownfish tank and the three Flatteners.

Sky is `noon-bay`. Two area exits lead back to Lagoon Key: the gangway at the west end of the pier, and the ferry dock on the plaza's west wall.

## Map

Top-down, north up, 100 units per column and 400 units per row.

```
x          -800        400         1600        2800        4000        5200        6400        7600        8800
z         +------------------------------------------------------------------------------------------------+
 -1800    |                                                                                                |
 -1400    |                 [hall tank N]        ~~~~~~~ shark pool, water at y -512 ~~~~~~~               |
 -1000    |G#S#####pier####A#===tube-a==\_slide-1_/   [deck] \\ramp-1\\      //ramp-2//      >> E landing  |
  -600    |                 [hall tank S]                                                            C cafe|
  -200    |D-----------------------------------------------------------------------------------------------|
   200    |D<<<<<<<<<<<<<<<<<<<<<<< fast line west, z 250 <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<         ^ <       |
   600    |[nw]                   [mid]                          nnnnnnnnnnnnn                       o pick|
  1000    |         w              e                  M K kiosk            [==ring-n slide==]              |
  1400    |            w >>> fast line east >>>/board(F|B)lp              L[ ring  tank ]))       [WT]     |
  1800    |                                            (  basin  )     [====ring-s slide====]       ))     |
  2200    | ^                                             [mb]                                      ))     |
  2600    | [LG]\\\\slide\\[CF] ppp                        du                                  [shark tank]|
  3000    |=== flat wall tank =================================== reef wall tank ==========================|
  3400    |                                                                                                |
          +------------------------------------------------------------------------------------------------+
```

Legend: `G` gangway exit, `S` spawn, `A` arrival trigger, `D` ferry dock exit, `C` cafe, `o` orb pickup, `K` kiosk (orb drop-off), `M` Mika, `F` fountain pillar, `B` bubble column, `lp` lily pad, `L` ring ladder, `[WT]` weather tower, `))` shark roof curve, `[mb]` Mika's bench, `du` filter duct, `[LG]` lifeguard tower, `[CF]` clownfish tank, `ppp` clownfish tank patrol, `w` and `e` the west and east Flattener lanes, `n` the plaza-north Flattener lane, `[nw]` and `[mid]` flat tank tiles.

## Fast line

`ap-fast-line` runs from the spawn to the fountain. The autopilot clears it in 25.9 s against a par of 31 s.

1. Spawn on the pier, 1024 units up, facing east. A short run passes the `ap-arrival` trigger, with Director Plain on the billboard to the left. Glass rails on both sides keep a first-time player on the pier.
2. The glass tube carries the run east for 1200 units, still at y 1024. This is the warm-up for bunny-hopping.
3. Slide-1 is a V trough at 55 degrees, 1400 units long, with its crease at y 896. Wren drops in and surfs it. A V cannot be fallen out of sideways, so this is the safe first surf.
4. The slide deck (top 768) is a breather between surfs.
5. Ramp-1 (60 degrees, falling from y 790) and ramp-2 (falling from y 600) chain over the open pool. Missing the second ramp drops Wren in the water, which respawns at the slide deck.
6. Ramp-2 throws Wren onto the east landing at speed. The line turns north past the cafe, then west.
7. A straight 7000-unit run west along z 250 is the long bunny-hop stretch, and the gloss meter fills here. `flattener-plaza-north` patrols beside it, so a stop here costs a strike.
8. The line swings north into the flat quarter at x 200, then east along z 1400. The paint disc restores flat ground under the line.
9. The finish gate sits by the fountain, where Mika waits with the main quest. No checkpoint sits inside a finish gate: `cp-fountain` is 350 units away, by Mika, so a respawn there can't finish an open run.

## Skills

Surf is taught first and tested hardest, because it is the chapter's skill.

- Surf, taught. Slide-1 is a V trough, so the player learns to hold strafe into a ramp without the risk of sliding off. The two shark ramps that follow are single-sided and steeper (60 degrees), and the pool under them punishes a lost line with a respawn, never a dead end.
- Surf, tested (`ap-chrome-clownfish-ledge`). The clownfish tank top is 224 units up, far above any jump. Wren climbs the 512-unit lifeguard tower by ladder and drops onto a 58-degree slide that runs toward the tank. Only a held surf carries enough speed to the ledge. The gate is a time trial with a par of 11 s.
- Surf, tested again (`ap-weather-gadget-ledge`). The weather tower ladder (640 units) feeds the shark roof curve, a 58-degree slide that lands on the 320-unit shark tank roof. Par 13 s.
- Surf, as a race. The tank ring (`ap-tank-ring`) wraps three descending slides around the jellyfish tank. It starts on the roof, reached by the ladder on the tank's west face. Dash's ghost runs it.
- Crouch-jump (`ap-bevel-tetra-duct`). The filter duct floor is 82 units up and the bench in front of it is 16 units up. That is a 66-unit rise: above the 56.8-unit standing jump and below the 74.8-unit crouch-jump. The mouth is 96 units tall, so Wren has to arrive crouched. Par 3 s.
- Air-strafe (`ap-bubble-dawn-ledge`). A walkable wedge climbs to the diving board, 576 units up and 80 wide. The glass fountain pillar (760 tall, out of crouch-jump reach from the board) stands in line with it, and the gate trigger sits in the pillar's shadow: behind it (x 4096 to 4240) and inside its width (z 1448 to 1552). A straight jump off the board either hits the pillar or flies past it on a line that only moves further from the shadow. Getting in takes an S-curve: out around the pillar, then back in behind it. The trigger floor is 208, above any crouch-jump from the basin rim (64) or the lily pad (32). The lily pad catches the landing, and the basin water respawns anyone who misses. Par 9 s.
- Ladders appear three times (lifeguard tower, weather tower, ring tank), always as the way up to a surf.
- Running and bunny-hopping fill the long plaza runs, and the gloss meter rewards them.

## Flatteners

Four Flatteners: three in the flat quarter and one beside the long plaza run. Speed 240, aggro radius 300.

- `flattener-clownfish-tank` loops x 1300 to 1900 and z 2300 to 2750, beside the clownfish tank. It guards the gate's landing, so a player who stops to admire the fish gets a strike.
- `flattener-quarter-west` patrols from (60, 900) to (460, 1500), about 170 units beside the fast line's cut through the quarter, so its aggro covers the line with 130 units to spare.
- `flattener-plaza-north` patrols z 420 between x 4600 and 5800, 170 units beside the fast line's run along z 250. It hunts every fast-line runner and touches none at speed; a stop on the run gets struck.
- `flattener-quarter-east` patrols x 1650 between z 950 and 1250, near the flat tank tiles.

The main quest asks the player to restore 60% of the plaza. Most flat cells are in this quarter, so painting them means sweeping it at speed. The Flatteners move slower than a running player, so constant motion keeps them off, and stopping invites a strike. Two strikes within 6 s respawn the player.

None patrol the fountain, the kiosk or the ring itself. An early build had one at the fountain, and it ended the kiosk delivery and the ring race for reasons that had nothing to do with either. Those routes test routing and surf, not dodging.

## Pars

Pars come from the headless autopilot, which plays each route through the real sim. Times are clean runs from the route's start checkpoint.

| Route | Autopilot | Par | Why |
| --- | --- | --- | --- |
| `ap-fast-line` | 25.9 s | 31 s | About 1.2 times a clean run. A player who surfs every ramp and keeps hopping makes it. |
| `ap-kiosk-refill` | 8.4 s | 50 s | Set by DESIGN.md. It is the area's first delivery, so the par is a soft introduction to carrying an orb. |
| `ap-tank-ring` | 14.6 s | 19 s | About 1.3 times a clean lap. Dash's ghost is the real target. |
| `ap-gate-clownfish` | 8.4 s | 11 s | About 1.3 times. Losing the surf costs more than the slack. |
| `ap-gate-weather` | 9.8 s | 13 s | About 1.3 times, rounded up for the longer ladder. |
| `ap-gate-bubble` | 7.0 s | 9 s | About 1.3 times. |
| `ap-gate-tetra` | 2.1 s | 3 s | About 1.3 times. Only a crouch-jump gets in at all. |

The route tests require each clean run to finish under 85% of par, so a small physics change cannot tip a route over.

## Gate tests

`aquarium-plaza.gates.test.ts` drives each skill gate with its skill taken away and checks that the run makes a real attempt but never enters the gate trigger:

- Clownfish and weather gates: the gate line with strafe released on the slide (the rider reaches the slide, slides off and ends on the floor), and a jump off each tower top past the slide's top edge.
- Tetra duct: a plain jump at the bench and a plain bunny-hop, never ducking. Both reach the sill.
- Bubble column: the gate line with no air control, and four straight jumps off the board's end past either side of the pillar.

## Walkthrough

`aquarium-plaza.walkthrough.ts` plays the story in order. Required legs: arrival (talk to Plain), descent through the pool, restore (an inward spiral through the flat quarter that takes the plaza past 60% restored) and meet Mika. Optional legs: lifeguard tower, clownfish gate, Mika's bench, tetra gate, cafe, kiosk delivery, Dash, ring climb, tank ring, diving board, bubble gate, weather tower, weather gate, back to the fountain and repaint edges (a loop along the south tank wall and the north strip that takes the plaza to 100% for a fork run). Both sets end by the fountain, where the `exit-lagoon-key` spline starts. The playthrough driver follows it to the ferry dock to go home.

The walkthrough test runs every leg through the real playthrough driver, from a save at chapter 1. It checks that each leg ends inside 90% of its time budget with no respawns, that all seven plaza quests complete, and that the walk home reaches Lagoon Key.

## Asset ids

Ids the level asks for. The asset pipeline maps them centrally.

Props: `ferry-sign-lagoon-key`, `cafe-table-set`, `flat-fish-icon-cluster`.

Sounds: `tube-hum`, `billboard-chime`, `tank-filter` (hall tanks and reef wall), `pool-pump`, `fountain-pump`, `kiosk-drip`, `duct-filter`, `jelly-tank-hum`, `shark-tank-filter`.

## Moodboard

- ref-09 (aquarium tunnel): the glass tube from the pier into the pool strip.
- ref-10 (pool caustics): the `caustic` tag on the plaza floor and the pool bed.
- ref-11 (reef fish against aqua): the orange and yellow accents the fish pickups should carry against the aqua water.
- ref-12 (jellyfish aquarium): the ring tank is a backlit jellyfish tank, and its sound is `jelly-tank-hum`.
- ref-13 (droplet splash): the fountain basin under the bubble gate, where a missed jump lands.
- ref-14 (underwater bubbles): the bubble column above the fountain, tagged `bubbles`.
- ref-15 (glass atrium): the chrome cap and plinth framing every glass tank, read as the mullion grid.
- ref-20 (reef tank): the long reef wall tank on the south side of the plaza.
- ref-37 (water ripple): the water surfaces of the pool, the fountain and the tank tops.

Nothing here copies a real aquarium, brand or logo.
