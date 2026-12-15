# Media district

## Concept

A dusk broadcast quarter built from giant screens and billboards. The Flatteners have frozen every screen on a grey test card, and the district has stopped talking. Wren arrives from the plaza, meets Plain face to face, gets a challenge from Dash, repaints the Low Feed and climbs the CPU-meter tower to fire the uplink. The way out to Lagoon Key opens from the uplink deck.

The area is about 9700u east to west (x -768 to 8896) and 6500u north to south (z -3968 to 2560). It has four height bands:

- the deck at y 0: plaza, Broadcast Avenue, the north street and Tank Street
- the Low Feed at y -512: a sunken screen street east of the gorge
- Captain's island at y -1280, in a sinkhole off the Low Feed
- the drain at y -1536 beside the island

The big screens are surf ramps. A screen that has been surfed gets its colour back, so the landmarks double as the route.

## Fast line

Route `md-fast-line`, par 24 s. The autopilot runs it in 20.1 s and hits a top speed of 795 u/s.

```
            x=0        1024              3584   4484              7552   8640
  z=-3712                                       +------ island ---+ drain
                                                |  Captain (-1280)|
  z=-2048                    [tallest board]    +---- sinkhole ---+
                             ladder, ramp ->  frame ledge (media-dusk)
  z=-1536   +--plaza--+  north street ======+ ticker bridge   north lot
            |         |  [headline block]   | clock tower         |
  z=-320    | spawn S |=== Broadcast Ave ===[Big Screen]  Low Feed (-512)
  z=0       |  1 ---> |------ 2 ----------> 3 ===surf==> 4 -> 5 sticky 6 [CPU tower] 7 uplink
  z=320     |         |  [billboard row]    | gorge       ^         |    roof, exit E
  z=896     |         |  Tank Street -> [tank board] -> lid    newsroom
  z=1536    +---------+                                      catwalks (slideshow)
```

1. Spawn on the plaza facing east and run straight down the middle of Broadcast Avenue. The avenue is 640u wide and flat, so the run-up is free.
2. The Avenue Flatteners patrol 288u above the street on both sides. At full speed they never close the distance.
3. At x 3584 the avenue ends at the Big Screen, a 60 degree ramp dropping into the gorge. Strafe into it and surf down about 800u. This is where the line reaches top speed.
4. Come off the screen onto the Low Feed at y -512 and keep the speed east down the middle of the feed street.
5. Release jump, then crouch-jump onto the sticky-note block at x 6976. Its 64u lip is above a normal jump and needs the crouch-jump's 74.8u.
6. Cross the block and grab the uplink ladder on the west face of the CPU-meter tower. The ladder climbs 448u to the roof.
7. Run east across the roof into the `md-uplink` trigger. The route finishes there.

## Skills

- **Running and air control.** Taught on the plaza and avenue, where there is room and nothing punishes a wide line.
- **Surf.** Taught on the Big Screen, which sits on the main path and has a wide 60 degree face. Tested on the tank billboard (glass, off Tank Street, ends on the tank lid where the angelfish sits) and the tallest billboard (from y 768 onto the frame ledge, where the media-dusk wallpaper sits). The two side surfs are `surf`-only triggers: the landing ledges sit above anything a jump can reach. The routes test runs at both ledges without surfing, from the avenue end, the clock ladder and the billboard ladder, and none of the runs enters a gate trigger.
- **Speed.** Tested by the captain gap. A 768u gap off the north edge of the Low Feed drops to Captain's island. It needs about 690 u/s at the edge. A runner topping out near 250 u/s, even with air-strafe gain, falls short into the sinkhole kill volume and respawns at `cp-captain`. The routes test checks both sides.
- **Crouch-jump.** Tested by the sticky-note block on the fast line and again on the way back from the island.
- **Ladders.** The uplink, the clock tower and the tallest billboard use them. A fourth ladder climbs out of the drain, so a missed island landing is not a dead end.
- **Running on catwalks.** The photo-slideshow gadget sits at the end of three narrow catwalks behind the newsroom. The cable trays above block jumps. The catwalk Flattener wakes as the player rounds catwalk node A and chases at 190 u/s: faster than a walk (130), slower than a run (250). A runner reaches the trigger about 150u clear of it. A walker gets struck twice and sent back to `cp-uplink`; a crouch-walker gets caught too. The routes test checks all three.

## Flatteners

Each one patrols a spline. Hunt speed sits under the line speed of its section, so a player who keeps moving gets away. A player who stops gets caught: two strikes inside 6 s respawn them at the last checkpoint.

- **Avenue north and south** (z +192 and -192, hovering at y 288). These cover the run-up. The line passes between them.
- **North street.** Covers the return from the billboard and the clock tower.
- **Feed street and feed north.** Loops on the Low Feed, at the Big Screen exit and near the north lot. This is the main repaint area, so a slow sweep draws a hunt.
- **Island.** A guard loop on Captain's island. Standing still there for 12 s gets two strikes and a respawn (routes test).
- **Tank lid.** Guards the angelfish landing. Standing still at the angelfish gets two strikes and a respawn (routes test).
- **Catwalk.** Hovers off the east edge of catwalk node A and chases anyone on the catwalks. Only a run outpaces it.
- **Newsroom.** Covers the orb drop-off and the catwalk entry.
- **Uplink roof.** A guard at the east end of the tower roof, off the line, so stopping at the uplink is not safe.

## Gloss field

The field is mixed. Five strips start flat: the avenue median, the gorge floor, the Low Feed street, the sinkhole rim and a corner of the island. Together they make about half the paintable ground. The repaint leg sweeps the Low Feed in lanes and reaches 74 % restored, past the 60 % the main quest asks for. The uplink run carries it to about 86 %. The walkthrough test checks both figures to within 2 points. On the side tour, studio-to-uplink sweeps both sides of the sticky block and the gorge edge before the climb, which takes the district to 100 % for a fork run.

## Pars

- `md-fast-line` 24 s. Autopilot time 20.1 s. The par gives about 20 % for a human line through the sticky block and ladder, which cost the most time.
- `md-headline-loop` 14 s. This is Dash's time trial: a loop of plaza, north street and avenue starting at `cp-dash`. Autopilot time 11.8 s.
- `md-breaking-news` 40 s. The story sets this. The bulletin orb is picked up beside the anchor on the plaza and dropped at the studio on the Low Feed. Autopilot time 11.9 s.

## Walkthrough

The required legs are arrival, meet-dash, repaint, uplink, then exit. The optional legs, in story order, are:

- slideshow and newsroom-drop
- captain-gap and captain-return
- to-billboard-fan and media-dusk
- to-mika-billboard and angelfish
- to-dash and headline-loop
- to-anchor and breaking-news
- studio-to-uplink

Every leg finishes with no respawn. The playthrough driver ends a leg up to 128 units short of its spline end and walks up to an NPC before talking, so the side legs are built for that: captain-gap and slideshow run on past Captain and the gadget, legs that end at an NPC stop hopping early enough not to slide past, media-dusk stands still on the ledge before the drop, and to-dash reaches Dash round the south side of the headline start gate so the trial clock starts with the loop.

## Asset ids

Every id the level data names, for the audio and art passes.

- Props: none. The landmarks are brushes (see the `landmark` tags in `media-district.geometry.ts`).
- Sounds: `bubble` (the billboard tank), `md-billboard-buzz` (Big Screen and tallest billboard), `md-clock-tick`, `md-cpu-hum`, `md-headline-ticker`, `md-slideshow-whir`, `md-sticky-rustle`, `md-uplink-beep`.
- Ambient lines: `md-citizens`, spoken by the anchor and the billboard fan.
- Sky: `media-dusk`.

## Moodboard

- ref-35: the wall-of-screens street and the stacked billboards along the avenue.
- ref-32: the out-of-focus city light that sets the dusk sky and the screen glow.
- ref-31: the green bands in the media-dusk wallpaper and sky.
- ref-43: the glass feed walls and the tinted glass on the tank billboard.
- ref-34: chrome on the uplink mast and dish.
- ref-36: the glass orbs, including the bulletin orb.
