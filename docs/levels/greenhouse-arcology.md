# Greenhouse arcology

## Concept

A climate-controlled food tower under a glass envelope. Wren comes in off the pier at the west wall, crosses a tiled atrium, then climbs the arcology the way water falls through it in reverse: up two flights of planter terraces, two vine trellises and a misting deck to the top of the forest canopy. The way down is the solar roof. It is one long 60 degree sheet of glass that runs from the canopy edge to the south lawn, and Wren surfs it.

The area is about 6000 x 6600 units of floor (x -1400..4600, z -3000..3600) plus the pier, and 1400 units tall at the envelope. Gloss starts patchy. The lower terraces and atrium floor are flat (grey), and the canopy and roof keep some shine, so the player paints the climb on the way up and gets it back as speed on the roof.

Sky preset is `greenhouse-mist`. Units are Source units, Y up.

## Fast line

`ga-fast-line`, par 52 s. Spawn to the south lawn hub. The autopilot runs it in 40.08 s.

```
 z
 ^                      N (trellis side)
 |
3380 |  o<==================================================== orb (O)    |
     |  "  FERN GARDEN (floor 0)          koi pond          leaf (192)  |
2600 +--"-------------------------+  patrol-canopy (z 2520, x 1250-1560) +
     |  "  CANOPY (top 960)       |                 balcony corridor    |
2100 |  " 6 <==================== 5 <-- B3 <-- B2 <-- B1 <---+          |
     |  " (radio band) trellis-2 ^ |  704   640   576          |         |
1600 |  "    \         v          |  TIER-2 DECK (top 512)  4 |         |
     |  "     7       [V] vault   +---------------------------+---------+
1000 |  " SOLAR \       shaft                         trellis-1 ^ ######  <- plant-room glass
     |  " ROOF   \                              TIER-1 (256)    3  |     |
 400 |  " (60deg) 8                                               patrol-tier-1
   0 |  " S ==1====>====2==A1==A2==A3==A4==========================>  (x 4520)
     |  "  ATRIUM      x1700 crouch-jumps x4  (64 per step)               |
-320 |  "    |   9       terraces-west (2450-2900) / east (3300-3750)     |
     |  "    |    \    duct shelf   irrigation tower                      |
-1500|  "     \    10                                                    |
     |  ""=====\=====>  (carry turns north to x 1700)                    |
-2300|          H                                                       |
     +------------------------------------------------------------------+
    -1400    600     1600     2600       3700     4400          x -->
```

`"` and `=` along the west and north edges are the seed-vault carry (below); `O` is the catalogue orb and `[V]` the vault shaft.

Beat by beat:

1. Spawn at (700, 8, 0) facing east on atrium tile. Hop the atrium and pass the `ga-atrium` reach band at x 1100..1250.
2. Release jump at x 1700 so the first takeoff is clean.
3. Terraces A: four planter steps of 64 units, faces at x 2600, 2984, 3368 and 3752. Each one is a crouch-jump taken 100 units before the face. Plain jumps clip the lip. Land on tier 1 (y 256) at checkpoint `cp-tier-1`.
4. Turn north. Hold jump to z 300, release at z 700 and climb trellis-1 at x 4100 onto the misting deck (y 512).
5. Run west along z 1600 and crouch-jump the three B terraces (faces 3000, 2616, 2232; tops 576, 640, 704). The top terrace is `cp-top-terrace`.
6. Take trellis-2 at z 2100 up the canopy wall onto the canopy (y 960) and bunny-hop west.
7. Cut the canopy diagonally to (1050, 1700) and drop off the south-west edge at (700, 1300). Ada's radio band covers the canopy's west edge (x 620..900), just before the drop.
8. Surf the solar roof south. The line holds the glass at (540, 870, 1000), (400, 625, 200) and (250, 366, -600), which is enough to reach about 1200 u/s.
9. Come off the roof foot at (90, 60, -1150). The south envelope wall and the long lawn soak up the overshoot.
10. Run out to the hub at (100, 8, -2300). The route ends there, beside the exit pier.

## Skills

- **Crouch-jump.** Every planter step is 64 units, which is above the 56.8 plain jump and under the 74.8 crouch-jump. Terraces A teach it on a wide, flat, low run where a miss costs one step. Terraces B repeat it 256 units higher. The pufferfish shelf tests it: the shelf is a through-duct with a 130-unit ceiling over a 64-unit floor, so only a crouch-jump gets in. The routes test confirms a plain jump fails there.
- **Ladders.** Trellis-1 and trellis-2 are vine ladders at 200 u/s. The line releases jump before each one, because a held jump pushes Wren off the vine. The vault shaft (the way out of the vault, 960 units on the shaft's west wall) and the irrigation tower are ladders too, for side content. The irrigation ladder is the only way onto the 448-unit tower top: the routes test removes it and shows a walk, a jump and a crouch-jump at the same face all fail.
- **Bunny-hop.** The atrium and the canopy are long flat runs between obstacles. Both are where the line holds jump.
- **Surf.** The solar roof is a 60 degree planes brush (normal y about 0.5, inside the 50..70 comfortable band). It is the only way down from the canopy that keeps speed. Dropping straight off any other edge costs the run.
- **Air strafe.** The dew leaf hangs off the balcony corridor east of the deck. The corridor has glass side rails, so Wren must leave the end of the corridor and curve onto the leaf in the air. The test shows a strafed approach lands and a straight-ahead jump never does.
- **Painting.** The flat regions start grey: the atrium (x 800..2400 by z -1100..700) and the A planters along the climb lane (x 2600..4100 by z -200..200). The planters' outer strips, under the terrace Flatteners, kept their shine. The repaint quest paints the atrium in rings and the climb paints the planters. The optional `wt-repaint-edges` leg hops the atrium's outer edge, which takes the area to 100 % for a fork run.

## Flatteners

Four Flatteners, tuned in `GA_FLATTENER` (`greenhouse-arcology.config.ts`), patrol short open splines (`PATROLS` in `greenhouse-arcology.splines.ts`). Each one hovers beside a stretch where stopping is tempting, inside aggro range of anyone who stands there, but off to the side of the line and slower than the line moves past it. Run speed between planter faces is 250 u/s and a ladder climbs at 200, so a hunter can only acquire a runner from the side or behind and never closes. A player who stops is caught.

- **flattener-terraces-west** and **flattener-terraces-east** (speed 160, aggro 450) hover at y 300 along z -320, 320 units south of the lane and above every planter top. West covers faces 1 and 2 (x 2450..2900), east covers faces 3 and 4 (x 3300..3750). The patrols are short so a stall at any face is back in range within seconds.
- **flattener-tier-1** (speed 100, aggro 480) hovers at y 300 over the east service corridor (x 4520, z 1100..1300), 420 units east of the trellis-1 foot. It is the slowest hunter because the climb is slow: the ladder plus the dismount over the deck lip take about 2.8 s, and the dismount crawls at about 30 u/s.
- **flattener-canopy** (speed 150, aggro 470) hovers along the canopy's north edge (z 2520, x 1250..1560), 420 units north of the trellis-2 top. The fast line and the vault carry turn south off the ladder, away from it.

Ladder tops set the limits. A hunter that could see a trellis climb at close range would catch every dismount, so no patrol sits near one.

Ada's radio call (`ga-canopy-radio`) blocks movement while the dialogue is open, and the sim keeps running. The canopy hunter usually picks Wren up at the trellis-2 top, so the radio band sits on the canopy's far west edge (x 620..900), about 1000 units from the patrol. By the time Wren reaches it the hunter has given up (past 1.5 times its aggro radius) and is flying home. The walkthrough stands still for 6 s at the band's east edge and asserts no Flattener touches anywhere in the walkthrough.

The routes test proves both halves:

- **Stopping is punished.** It drives the fast line to each of the four A takeoff points, the trellis-1 foot and the trellis-2 dismount, then stands still. Before each run it idles at the spawn for 0 s up to one full patrol cycle in 0.5 s steps, so the hunter is met in every phase. Every phase must be touched within `GA_STALL_SECONDS` (10 s). Worst cases: faces 1 to 4 at 6.9, 1.8, 2.7 and 1.5 s, trellis-1 foot 3.1 s, canopy 4.5 s.
- **Moving is not.** The fast line and the sticky-note line are run after the same idle sweep, across the longest patrol cycle. No run is touched. The vine climb, the seed-vault carry, the six shifted starts and the whole walkthrough also assert zero touches.

## Pars

The pars come from the quest data (`src/lib/story/data/quests.data.ts`). The level does not set them, except Dash's vine climb. They live in `GA_PARS` so the routes and the quests agree.

| Route | Kind | Par | Autopilot | Share |
| --- | --- | --- | --- | --- |
| ga-fast-line | fast-line | 52 s | 40.08 s | 77 % |
| ga-vine-climb | time-trial | 36 s | 27.36 s | 76 % |
| ga-sticky-note-line | time-trial | 40 s | 30.50 s | 76 % |
| ga-seed-vault | delivery | 65 s | 51.41 s | 79 % |

Every route leaves about 25 % headroom, enough for a human who misses one crouch-jump and recovers on the next step, and not enough to dawdle.

**Sticky-note line.** "Find the terrace line that gets there." The route is the whole terrace line: it starts on the lawn at `cp-lawn`, crosses the atrium, crouch-jumps the four A planters, climbs trellis-1, runs the deck and crouch-jumps the three B planters along the north lane (z 1800) to the note on the top-terrace glass.

**Seed vault.** The catalogue orb waits in the far north-east corner of the fern garden (3900, 3380). The vault is at the bottom of a shaft in the canopy's south-east corner (x 1300..1492, z 1100..1292), so the carry ends with a 960-unit drop. The deck and the plant-room glass across the east service corridor wall the garden off from the atrium, so the shortest carry goes all the way round: west along the garden at hop speed, south down the west lawn past the roof foot, a wide turn east (the pufferfish shelf punishes a tight one at 1000 u/s), then the whole climb: four crouch-jumps, trellis-1, three crouch-jumps, trellis-2, and the shaft. The timer only runs while the orb is carried, so the walk from the tender to the orb is free.

Possible expert skip (not tested): the carry reaches about 1100 u/s on the west lawn. Climbing the 960-unit solar roof by surfing up it needs about 1240 u/s, which would skip both terrace flights and both trellises. If a player manages it, it is left in as a speedrun line for the delivery.

Robustness: the routes test starts the fast line and the vine climb from six shifted and rotated starts. All of them finish under par with no touch.

## Moodboard

- **ref-21 eden-biomes.** The glass envelope walls. The area is one big enclosed volume and not an open-air garden.
- **ref-22 cloud-forest-dome.** Planted walls, mist plumes, and a canopy you climb to. Trellis-2 runs up a planted wall.
- **ref-23 supertrees.** The monstera stalk at the balcony and the tall trunk silhouettes against the glass.
- **ref-24 bonsai.** Bonsai props on the terrace edges, to give scale against the 64-unit steps.
- **ref-25 rice-terraces.** The two planter flights. Long, shallow, stacked, each step a clear horizontal line.
- **ref-26 solar-panels-sky.** The solar roof. One tilted sheet of glass with the sky behind it.
- **ref-29 forest-mist-rays.** Mist rays through the canopy and vertical planting along terrace edges.

None of the refs are copied. No real building, logo or product is modelled.

## Asset ids

The renderer and audio map these ids later. Props (`prop` entities, `propId`):

- `bonsai`: planter edges on both terrace flights.
- `fern`: Kevin, on the deck by the gardener.
- `butterfly-swarm`: over the canopy and the atrium.
- `mist-plume`: on top of both misting towers.

Sounds (`sound` entities, `soundId`), one per landmark machine:

- `misting-tower`: both misting towers.
- `irrigation-pump`: the irrigation tower.
- `canopy-radio`: Ada's radio mast on the canopy.
- `vault-fans`: the seed-vault shaft.
- `solar-inverter`: the solar roof.
- `waterfall`: the koi pond in the fern garden.
