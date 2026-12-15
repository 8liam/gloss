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
2600 +-----------------------------+---------------------------------+
     | CANOPY (top 960)            |   [vault]   .  balcony  leaf    |
     |  patrol-canopy loop         |    shaft    .  corridor (192)   |
2100 |  6 <======================= 5 <-- B3 <-- B2 <-- B1 <---+      |
     |  (radio)   trellis-2 ^      |  704   640   576          |     |
1600 |      \                      |  TIER-2 DECK (top 512)  4 |     |
     |       7                     +---------------------------+-----+
1000 |  SOLAR   \                                         trellis-1 ^ |
     |  ROOF     \                               TIER-1 (256)       3 |
 400 |  (60 deg)  8                                         patrol-tier-1
   0 |  S  ==1====>====2==A1==A2==A3==A4=========================>    |
     |  ATRIUM      x1700 crouch-jumps x4  (64 per step)              |
-520 |      |   9        patrol-terraces ------------                 |
     |      |    \    duct shelf   irrigation tower                   |
-1500|  pier \    10                                                  |
     |        \  LAWN                                                 |
-2300|          H                                                     |
     +----------------------------------------------------------------+
    -1400    600     1600     2600       3700     4400          x -->
```

Beat by beat:

1. Spawn at (700, 8, 0) facing east on atrium tile. Hop the atrium and pass the `ga-atrium` reach band at x 1100..1250.
2. Release jump at x 1700 so the first takeoff is clean.
3. Terraces A: four planter steps of 64 units, faces at x 2600, 2984, 3368 and 3752. Each one is a crouch-jump taken 100 units before the face. Plain jumps clip the lip. Land on tier 1 (y 256) at checkpoint `cp-tier1`.
4. Turn north. Hold jump to z 300, release at z 700 and climb trellis-1 at x 4100 onto the misting deck (y 512).
5. Run west along z 1600 and crouch-jump the three B terraces (faces 3000, 2616, 2232; tops 576, 640, 704). The top terrace is `cp-topTerrace`.
6. Take trellis-2 at z 2100 up the canopy wall onto the canopy (y 960) and bunny-hop west.
7. Cut the canopy diagonally past the radio at (1050, 1700) and drop off the south-west edge at (700, 1300).
8. Surf the solar roof south. The line holds the glass at (540, 870, 1000), (400, 625, 200) and (250, 366, -600), which is enough to reach about 1200 u/s.
9. Come off the roof foot at (90, 60, -1150). The south envelope wall and the long lawn soak up the overshoot.
10. Run out to the hub at (100, 8, -2300). The route ends there, beside the exit pier.

## Skills

- **Crouch-jump.** Every planter step is 64 units, which is above the 56.8 plain jump and under the 74.8 crouch-jump. Terraces A teach it on a wide, flat, low run where a miss costs one step. Terraces B repeat it 256 units higher. The pufferfish shelf tests it: the shelf is a through-duct with a 130-unit ceiling over a 64-unit floor, so only a crouch-jump gets in. The routes test confirms a plain jump fails there.
- **Ladders.** Trellis-1 and trellis-2 are vine ladders at 200 u/s. The line releases jump before each one, because a held jump pushes Wren off the vine. The vault shaft and the irrigation tower are ladders too, for side content.
- **Bunny-hop.** The atrium and the canopy are long flat runs between obstacles. Both are where the line holds jump.
- **Surf.** The solar roof is a 60 degree planes brush (normal y about 0.5, inside the 50..70 comfortable band). It is the only way down from the canopy that keeps speed. Dropping straight off any other edge costs the run.
- **Air strafe.** The dew leaf hangs off the balcony corridor east of the deck. The corridor has glass side rails, so Wren must leave the end of the corridor and curve onto the leaf in the air. The test shows a strafed approach lands and a straight-ahead jump never does.
- **Painting.** The flat regions (x 800..2400 by z -1100..700, and the terraces A band) start grey. The repaint quest paints them in rings around the atrium. The walkthrough reaches 72 % restore there.

## Flatteners

Three Flatteners on patrol splines, each tuned in `greenhouse-arcology.config.ts`.

- **patrol-terraces**, open spline along z -520 from x 2700 to 3700. It walks the south edge of the A terraces, 520 units off the fast line. A runner on the z 0 lane stays outside its 240 aggro radius. A player who drifts south toward the irrigation tower (axolotl) has to deal with it.
- **patrol-tier-1**, open spline along x 4360 from z 500 to 1300, aggro 200. It guards the east rail of tier 1 next to trellis-1. The line turns north at x 4100, 260 units in, so a clean turn passes it and a wide one gets caught.
- **patrol-canopy**, closed loop at z 2450..2520 across the north edge of the canopy, aggro 220, speed 240. It covers the back edge, above the vault and the gardener. The fast line and the radio both sit in the south half of the canopy and stay clear.

None of them stand on the line itself. The routes test fails a run that touches a Flattener.

## Pars

The pars come from the quest data (`src/lib/story/data/quests.data.ts`). The level does not set them. They live in `GA_PARS` so the routes and the quests agree.

| Route | Kind | Par | Autopilot | Share |
| --- | --- | --- | --- | --- |
| ga-fast-line | fast-line | 52 s | 40.08 s | 77 % |
| ga-vine-climb | time-trial | 36 s | 27.36 s | 76 % |
| ga-sticky-note-line | time-trial | 40 s | 8.86 s | 22 % |
| ga-seed-vault | delivery | 65 s | 3.78 s | 6 % |

The fast line and the vine climb leave about 25 % headroom, enough for a human who misses one crouch-jump and recovers on the next step. The sticky-note line is short (deck to top terrace along z 1800), so its 40 s par leaves room to find the route the first time. The seed vault par is timed from the quest giver. The autopilot starts beside the orb at `cp-topTerrace`, so its 3.78 s is only the carry: down the B terraces along z 1976 and down the vault shaft. A player also has to walk from the gardener to the orb first.

Robustness: the routes test starts the fast line and the vine climb from six shifted and rotated starts. All of them finish within about 2 s of the baseline.

## Moodboard

- **ref-21 eden-biomes.** The glass envelope walls. The area is one big enclosed volume and not an open-air garden.
- **ref-22 cloud-forest-dome.** Planted walls, mist plumes, and a canopy you climb to. Trellis-2 runs up a planted wall.
- **ref-23 supertrees.** The monstera stalk at the balcony and the tall trunk silhouettes against the glass.
- **ref-24 bonsai.** Bonsai props on the terrace edges, to give scale against the 64-unit steps.
- **ref-25 rice-terraces.** The two planter flights. Long, shallow, stacked, each step a clear horizontal line.
- **ref-26 solar-panels-sky.** The solar roof. One tilted sheet of glass with the sky behind it.
- **ref-29 forest-mist-rays.** Mist rays through the canopy and vertical planting along terrace edges.

None of the refs are copied. No real building, logo or product is modelled.
