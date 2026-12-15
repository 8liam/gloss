# GLOSS story bible

This is the source of truth for story, tasks, jokes and the ids each level must provide. Story data lives in `src/lib/story/data/`. The tables under "Tasks" and "Level contracts" are derived from that data (`levelContract()` returns the per-area ids), and `tests/unit/story/story-data.test.ts` fails if any quest or contract id is missing from this file. Change the data first and the doc second.

## Premise

It is 2008, in a world where the promised future got built. Halcyon Bay is an archipelago city designed by the Halcyon Corporation: glass towers with fish tanks in the walls, a maglev on stilts, wind turbines on every ridge, rooftop gardens, water-drop data kiosks on street corners, bubbles rising from the bay for no stated reason, and always that one blue sky.

Data is physical. The network is a real cloud parked over the bay, called the Cloud. When it lags, couriers called syncers carry glass data orbs across the rooftops by hand.

The player is Wren Sato, a syncer from Lagoon Key, the island where the original servers sit inside a lighthouse.

The threat is Halcyon 8: Clarity, an update rolling out one district at a time. Updated districts go flat. Gradients vanish, glass becomes solid tiles, the sky turns #F2F2F2, fish become icons, and people forget things, because decorative memory is deprecated.

It is the death of skeuomorphism told as a disaster movie. The game mocks both styles. The gloss really is slow and the flat really does load. Neither side is the villain, and both sides are a little ridiculous.

### Core loop

Speed fills the Gloss meter. Running through a flattened area with a high meter paints it back: gradients return, glass turns clear, the fish start swimming again. There is no combat.

Flatteners are polite square drones that hunt syncers. The first touch flattens the edges of the screen. The second sends the player to the last checkpoint. Every Flattener says "sorry" when it touches you, and means it.

## Rules for writing Wren

Wren is never gendered and never gets a pronoun of any kind. That rules out masculine, feminine and singular-they forms alike. Restructure the sentence or use the name. Characters talk to Wren as "you". Wren's own lines are short and contain no gendered words. The tests scan every string in story data and this file for a pronoun in any sentence that names Wren.

## Cast

### Wren Sato

A syncer from Lagoon Key. Fast, quiet, bad at standing still. Speaks in two to five words, usually a yes. Wren's feet do the rest of the talking.

### Pip

A glass dolphin assistant that lives in the HUD. Far too helpful. Offers help with things that do not need help ("It looks like you are falling. Would you like help with that?"). Pip is the original OS shell of Halcyon Bay and is on the Clarity deprecation list. Pip knows, hides it badly, and changes the subject to nice rooftops.

Voice: cheerful, eager, slightly broken. Offers options nobody asked for. Cites made-up statistics. Gets quietly sincere exactly once, in the Cloud.

### Director Imogen Plain

Runs the Clarity Initiative. Not a cartoon villain. The gloss really is slow: a tram once stopped for nine minutes to render its own reflection. The city really is crashing. Plain grew up in the gloss and believes flat saves lives.

Voice: calm, dry, precise. Quotes load times. Never raises her voice. Has a sense of humour, which shows up as understatement.

### Ada Okonkwo

Lighthouse sysadmin on Lagoon Key. Wrote the original city on a machine with less memory than a shoe. Surrounded by CRTs and spare fans, all named. Grumpy and kind. The mission giver.

Voice: short sentences, imperatives, affection disguised as complaints. Calls the player by name when it matters.

### Dash

Rival syncer. Runs time-trial ghosts and trash-talks over race chat. Signs with Clarity in the greenhouse chapter for a flat courier contract and a very good grey jacket. Comes back in the Media District after seeing the arcology gardener forget the names of the ferns. Keeps the jacket.

Voice: race chat. Lowercase, `[race chat]` prefix, "u" for you, "lol. lmao even." Bravado on top, real feelings underneath, typed fast.

### Mika

Nine years old. Runs the aquarium shop on Tuesdays, Thursdays and when an aunt is at the dentist. Wants every fish rescued from the flattened districts. Keeps the fish list on an arm, in pen. The heart of the side quests. Rescued fish swim in the lighthouse aquarium on Lagoon Key.

Voice: fast, sincere, specific. Corrects adults. Insists the axolotl counts.

### Citizens

Short ambient lines. In glossy districts they are warm and specific: Gregory the turtle, the maglev that hums a B-flat, a fern called Kevin. In flat districts they speak in toast notifications: "Fish: 0 items." "Reminder: You had a feeling here once. (Dismiss)"

## Chapters

The hub is Lagoon Key. Every chapter starts and ends there, and the hub fills with rescued things between chapters: fish in the lighthouse tank, gadgets on Ada's desk, wallpapers on the boot screen.

A chapter advances when its main quest completes. Each main quest unlocks the next area.

### Chapter 0: Lagoon Key (tutorial)

Ada wakes Wren: the bay is lagging and orbs are stacking up on the keyboard. The first run teaches movement, the first delivery teaches orbs, and at the lighthouse door Ada points at the skyline. Aquarium Plaza went grey at seven this morning. Pip calls it weather. Ada calls it an update.

Island tasks open up after the tutorial: fix three water filters, chase a kite across the dunes, relaunch the turbines, ferry orbs to the lighthouse, and race Dash's ghost on the dune loop.

### Chapter 1: Aquarium Plaza (teaches surf)

The plaza's curved tank walls are surf ramps. Director Plain appears on a billboard, polite and reasonable, with a tram statistic. Restoring 60% of the plaza wakes the tanks, and Mika arrives with a clownfish that has become a small orange circle. Fish rescues begin.

### Chapter 2: Skyrail Heights (long rooftop run)

The maglev is down. A long rooftop route across the Heights, with bubble trails for wayfinding: follow the bubbles and the line is always there. Plain broadcasts to the district and compliments the player's times, then calls them forty seconds of uptime.

### Chapter 3: Greenhouse Arcology (vertical climbs)

A tower of terraces climbed with crouch-jumps up planters and ladders. Dash signs with Clarity in the atrium. At the canopy Ada finds the Clarity removal list in the patch notes. The last line item is "Legacy assistant shell (dolphin)". Pip says it is a different dolphin.

### Chapter 4: Media District (hardest)

Half flat already, with the most Flatteners. Plain meets the player in person and shows the server log: three crashes a day, and a hospital tower that blinks while the lobby fish re-render. Dash quits Clarity because nobody remembers the fern called Kevin, and races the player to the uplink.

### Chapter 5: The Cloud (finale)

Climb into the server space inside the Cloud and run the final surf and bunny-hop gauntlet while the world flattens behind you. Pip confesses: on the list, scheduled for removal at full rollout, known since the plaza. At the original servers Ada and Plain each make their case and hand the decision to the player.

## Endings

The final choice is `final-choice` in dialogue `final-council`, with options `archive` and `update`. Choosing sets the save flag `final-choice-made` and the runtime decides the ending from `ENDING_RULE_DATA`. When several endings qualify, the highest priority wins.

| Ending | Exact condition | Priority |
| --- | --- | --- |
| Archive | `choices.final-choice == archive` | 1 |
| Update | `choices.final-choice == update` | 1 |
| Fork (secret, true) | flag `final-choice-made`, every area in `AREA_IDS` at `restoredPercent` 100, and every fish in the fish registry rescued | 10 |

Fork outranks both, so a completionist gets Fork with either option. Lagoon Key starts at 100% because it is never flattened. Missing one fish, or one area at 99%, falls back to the chosen ending.

### Archive

Ada copies the city into the lighthouse servers. Glossy forever, offline forever. Nothing breaks and nobody new arrives. A citizen says "Lovely day" three times. Pip saves the bittersweet feeling as a file you cannot open. Credits: glossy, over the default wallpaper, scrolling slower each loop until they stop on a reflection.

### Update

Clarity finishes. Average load time: zero point four seconds. Every tram is on time and nobody remembers the fish. Mika asks why the lighthouse tank is empty. Plain says it is optimized. Pip is gone and the only trace is a toast: "A dolphin was here. (Dismiss)". Credits: flat, #F2F2F2, black text in a plain neo-grotesque system sans, as a joke. Never name or ship a specific commercial typeface. One credit reads "Gloss (deprecated)".

### Fork

Pip and Plain refuse to pick and merge the styles instead: shine on things you are meant to touch, gradients where they help people find their way, flat where you need to read, and no bevels on the tax forms. Warm, fast, readable. Ada calls it a fork. Plain negotiates compressed tram reflections. Captain the goldfish is round again, and fast. Credits: both styles side by side, merging line by line, with the rescued fish swimming behind the text.

## Runtime contract

`StoryRuntime(save, bus, options)` lives in `src/lib/story/story-runtime.ts`. It runs in Node and mutates the save in place.

- Quest status moves locked, available, active, completed. A quest is available when the save's chapter is at least the quest's chapter, its area is unlocked and every prerequisite is complete. Every chapter has a main quest.
- Main quests start themselves. Side quests start on `interact` with event `quest:<questId>`, or on the first event that satisfies their first objective. When a quest starts from `quest:` and its first objective is a talk, that dialogue plays.
- NPC placements carry `offersQuestId` for every side quest with a placed giver. The sim emits `interact` with event `quest:<id>` when the player talks to that NPC and `availableQuests()` includes the quest; otherwise it emits `talk:<dialogueId>`. Pip-given quests have no NPC.
- Objectives complete in order. Progress persists as save flags `q:<questId>:<index>`, so a reloaded save resumes mid-quest. Each objective emits `quest/progress` once, never after the quest completes.
- `restore`, `collect` and `choose` objectives also complete from save state, so finding a fish before Mika asks still counts once its skill gate is cleared.
- `deliver` and `finish-route` complete on any finish. Par is for best times and medals, not a fail state. `beat-ghost` completes only when `beatGhost` is true.
- Best times and deliveries file under the area that owns the route or delivery id in quest data, then the id's area prefix, then `save.currentArea`.
- Ghosts: the sim owns ghost existence. `route/finished.beatGhost` is null when no ghost was loaded for the run. Whoever writes the ghost store keeps `save.ghostRoutes` in step; the story only reads `beatGhost`.

### Dialogue and choices

1. A dialogue starts from `startDialogue(id)`, or an `interact` or `trigger/entered` with event `talk:<dialogueId>`. The runtime emits one `dialogue/line` per line, in order. `playingDialogue()` returns the dialogue in progress and `getDialogue(id)` returns its lines and optional choice.
2. No choice: the dialogue box emits `dialogue/ended` when the player closes it. That completes talk objectives. Set `autoEndDialogue` for headless runs.
3. With a choice: after the last line the dialogue box shows `getDialogue(id).choice` and emits `choice/made`. The runtime records the choice, then emits `dialogue/ended` itself. It never auto-ends a dialogue with a choice.
4. The final choice then emits `ending/reached` once and plays the epilogue. A replayed final choice after an ending is ignored.

Talk triggers (`trigger/entered`) play their dialogue the first time (flag `talk-seen:<dialogueId>`), then only while it is a current talk objective. `interact` always plays, so idle NPC chat repeats.

- `flattener/touched` makes Pip say a strike line.
- The HUD calls `pipLine(situation)` for `falling`, `stopped`, `high-speed`, `strike`, `minimize-clicked` and `idle`, and NPCs call `ambientLine(ambientId, flat)`. Each pick key has its own rng stream seeded from hash(seed, key), so lines repeat exactly per seed whatever else was asked, and never repeat back to back.
- The sim must emit `area/restored` with the area's percent as it changes, and `area/entered` on arrival.

## Tasks

38 quests: 6 main and 32 side. Every quest names the movement skill it teaches or tests.

| Skill | Count |
| --- | --- |
| surf | 7 |
| bhop | 5 |
| crouch-jump | 5 |
| ladder | 5 |
| run | 4 |
| air-strafe | 4 |
| route | 4 |
| speed | 4 |

Par lists the par time of each timed objective. "ghost" means the quest races a Dash ghost.

### lagoon-key

| Id | Kind | Skill | Giver | Ch | Pitch | Par |
| --- | --- | --- | --- | --- | --- | --- |
| `main-first-sync` | main | run | ada | 0 | Ada needs one orb carried from the dock gate to the lighthouse before the Cloud sits on the bay. | 60s |
| `lk-water-filters` | island-task | crouch-jump | ada | 0 | The bay filters sit in vents under the boardwalk. Crouch-jump into each one and kick it back on. | - |
| `lk-kite-chase` | island-task | air-strafe | citizen | 0 | A kite has escaped across the dunes. Steer in the air between dune crests to stay under it. | - |
| `lk-turbine-relaunch` | island-task | ladder | ada | 0 | Three wind turbines stalled when the Cloud lagged. Climb each ladder and slap the big green button. | - |
| `lk-orb-ferry` | delivery | route | ada | 0 | Two piers, two orbs, one lighthouse. Find the line that skips the boardwalk queue. | 40s, 45s |
| `lk-trial-dune-loop` | time-trial | bhop | dash | 0 | Dash left a ghost on the dune loop. Chain hops over the sand and don't touch the ground long enough to notice it. | 38s, ghost |
| `lk-gadget-confident-clock` | gadget | ladder | pip | 0 | Something in the lamp room keeps insisting it is 4:15. Climb the lighthouse ladder and take it home. | - |
| `fish-glass-guppy` | fish-rescue | run | mika | 1 | A glass guppy is stranded on the sandbar. Run it before the tide comes in. You will have to trust it is there. | - |

### aquarium-plaza

| Id | Kind | Skill | Giver | Ch | Pitch | Par |
| --- | --- | --- | --- | --- | --- | --- |
| `main-plaza-reboot` | main | surf | ada | 1 | Aquarium Plaza went flat at seven this morning. Surf the tank ramps fast enough to make it remember. | - |
| `fish-chrome-clownfish` | fish-rescue | surf | mika | 1 | Mika's clownfish is stuck in the flat tank. Surf the curved glass wall to reach the top of the tank. | - |
| `fish-bevel-tetra` | fish-rescue | crouch-jump | mika | 1 | The bevel tetra hid in a filter duct. Crouch-jump into the duct mouth from the bench. | - |
| `ap-kiosk-refill` | delivery | run | citizen | 1 | The water-drop kiosk by the fountain is down to one drop of data. Run it a fresh orb before lunch. | 50s |
| `ap-trial-tank-ring` | time-trial | surf | dash | 1 | Dash's ghost has owned the tank-ring surf loop since Thursday. It has also been bored since Thursday. | ghost |
| `ap-wallpaper-bubble-dawn` | wallpaper | air-strafe | pip | 1 | A wallpaper is caught in the bubble column over the fountain. Steer through the column mid-air to grab it. | - |
| `ap-gadget-weather` | gadget | surf | pip | 1 | A weather gadget is stuck on the shark-tank roof. Surf the roof curve to reach it. The forecast will not change. | - |

### skyrail-heights

| Id | Kind | Skill | Giver | Ch | Pitch | Par |
| --- | --- | --- | --- | --- | --- | --- |
| `main-skyrail-run` | main | route | ada | 2 | The maglev is down and the rooftops are the only line. Follow the bubble trail across the Heights. | 120s |
| `sh-rooftop-relay` | delivery | bhop | citizen | 2 | Three roofs, two gaps, one orb. Keep hopping and the gaps stop being gaps. | 55s |
| `sh-antenna-boost` | delivery | ladder | ada | 2 | The tallest antenna needs a fresh orb at the very top. The only way up is the maintenance ladder. | 70s |
| `fish-gradient-koi` | fish-rescue | air-strafe | mika | 2 | A gradient koi lives in a pond between two towers. Bend the jump in mid-air to land on the pond deck. | - |
| `sh-trial-maglev-sprint` | time-trial | speed | dash | 2 | Race the maglev rail end to end, beside the stalled train. Dash already did. Dash will mention it. | ghost |
| `sh-wallpaper-turbine-sunset` | wallpaper | route | citizen | 2 | A wallpaper is pinned to the highest turbine hub. Find the rooftop line that reaches it. | 45s |
| `sh-gadget-mood-meter` | gadget | bhop | pip | 2 | A mood meter is ticking on a row of rooftop vents. Hop the vents without stopping. | 20s |

### greenhouse-arcology

| Id | Kind | Skill | Giver | Ch | Pitch | Par |
| --- | --- | --- | --- | --- | --- | --- |
| `main-greenhouse-climb` | main | crouch-jump | ada | 3 | The arcology is a tower of terraces. Crouch-jump up the planters to the canopy before Clarity reaches it. | - |
| `fish-dropshadow-pufferfish` | fish-rescue | crouch-jump | mika | 3 | The pufferfish is hiding under a low planter shelf with its shadow. Crouch-jump in, crouch-jump out. | - |
| `fish-reflection-axolotl` | fish-rescue | ladder | mika | 3 | An axolotl is up the irrigation tower. It is not a fish. Mika says it counts. Climb the ladder and don't argue. | - |
| `ga-seed-vault` | delivery | ladder | citizen | 3 | Carry the seed catalogue orb down the ladder shaft to the vault before the mist sprinklers fog it. | 65s |
| `ga-trial-vine-climb` | time-trial | crouch-jump | dash | 3 | Dash ran the vine climb for Clarity. The ghost is flat-shaded now. Catch something with no highlight. | ghost |
| `ga-wallpaper-dew-leaf` | wallpaper | air-strafe | citizen | 3 | A wallpaper hangs off the tip of the giant monstera. Steer off the balcony and curve around the leaf. | - |
| `ga-gadget-sticky-note` | gadget | route | pip | 3 | A sticky note is stuck to the top terrace glass. It says 'buy milk'. Find the terrace line that gets there. | 40s |

### media-district

| Id | Kind | Skill | Giver | Ch | Pitch | Par |
| --- | --- | --- | --- | --- | --- | --- |
| `main-media-blackout` | main | speed | ada | 4 | The Media District is half flat already. Meet Plain in person, win Dash back, and keep the uplink shining. | - |
| `fish-lens-flare-angelfish` | fish-rescue | surf | mika | 4 | The lens-flare angelfish is in a billboard tank. Surf the curved billboard face to reach the tank lid. | - |
| `fish-captain` | fish-rescue | speed | mika | 4 | Mika's first goldfish is in the flattest part of the district. Hit it at full gloss or it stays an icon. | - |
| `md-breaking-news` | delivery | speed | citizen | 4 | The evening bulletin is on an orb and the anchor goes live in forty seconds. No pressure. Some pressure. | 40s |
| `md-trial-headline` | time-trial | bhop | dash | 4 | Dash is back and wants a rematch on the headline loop. Dash's ghost now has the gloss back, and so do the excuses. | ghost |
| `md-wallpaper-media-dusk` | wallpaper | surf | citizen | 4 | A wallpaper is wedged at the top of the tallest billboard. Surf the billboard ramp to reach it. | - |
| `md-gadget-slideshow` | gadget | run | pip | 4 | A photo slideshow is cycling on the newsroom roof. Run the catwalks to it before a Flattener reaches it. | - |

### the-cloud

| Id | Kind | Skill | Giver | Ch | Pitch | Par |
| --- | --- | --- | --- | --- | --- | --- |
| `main-the-cloud` | main | surf | ada | 5 | Climb into the Cloud and run the gauntlet while the world flattens behind you. Then decide what Halcyon Bay becomes. | 150s |
| `tc-wallpaper-cloud-interior` | wallpaper | bhop | pip | 5 | A wallpaper drifts between the server racks. Chain hops across the floating packets to catch it. | 25s |


## Collectibles

### Fish (Mika)

Rescued fish swim in the lighthouse aquarium. Fork needs all eight.

| Id | Name | Description |
| --- | --- | --- |
| `glass-guppy` | Glass guppy | Completely transparent, so rescuing it is mostly a matter of faith. Mika swears it is in the bag. |
| `chrome-clownfish` | Chrome clownfish | Reflects whatever swims next to it. Right now that is Mika's face, pressed against the glass. |
| `bevel-tetra` | Bevel tetra | Has a 2px bevel on every edge. Swims in tight formation with nobody, because the rest of the school got flattened. |
| `gradient-koi` | Gradient koi | Orange at the nose, white at the tail, every shade between rendered by hand. Judges commuters. |
| `dropshadow-pufferfish` | Drop-shadow pufferfish | Casts a shadow 4px down and to the right, even underwater, even at night. Puffs up when anyone threatens the shadow. |
| `reflection-axolotl` | Reflection axolotl | Not a fish. Mika has been told. Mika wrote "FISH" on the tag anyway, in marker, twice. |
| `lens-flare-angelfish` | Lens-flare angelfish | Leaves a lens flare wherever it swims. The Media District used it as a free special effect for six years and never paid it. |
| `captain` | Captain the goldfish | Mika's first goldfish. Half an icon when found: a flat orange shape with a dot for an eye. |

### Gadgets

Desktop-widget parodies. Found gadgets sit on the title desktop.

| Id | Name | Description | Source |
| --- | --- | --- | --- |
| `confident-clock` | Confident clock | Tells the time with total conviction. The time it tells is 4:15. It has always been 4:15. It has a chrome bezel, so it wins every argument. | `lk-gadget-confident-clock` |
| `weather-gadget` | Weather gadget | Current conditions: Aero. Tonight: Aero. Five-day outlook: Aero, Aero, Aero, Aero, Aero. | `ap-gadget-weather` |
| `mood-meter` | Processor mood meter | Two green bars that show how your computer feels. Left bar: fine. Right bar: also fine, but in a different way. | `sh-gadget-mood-meter` |
| `sticky-note` | Sticky note | Glossy yellow, curled corner that took longer to render than this paragraph. Says "buy milk". Has said "buy milk" since 2006. | `ga-gadget-sticky-note` |
| `photo-slideshow` | Photo slideshow | Cycles through your photos with a gentle cross-fade. You have one photo. It is of this slideshow. | `md-gadget-slideshow` |
| `battery-meter` | Battery meter | Reads 100%. Always 100%. Not plugged into anything. Asking how voids the warranty. | reward, `lk-orb-ferry` |
| `rounding-calculator` | Rounding calculator | Rounds every answer to the nearest nice number. 7 x 8 = about 50. Ada does the lighthouse budget on it. | reward, `md-breaking-news` |

### Wallpapers

Wallpapers become title-desktop backgrounds.

| Id | Name | Description | Source |
| --- | --- | --- | --- |
| `halcyon-default` | Halcyon Bay (default) | Green hill, blue sky, one cloud that is contractually required to be there. | reward, `main-first-sync` |
| `kite-season` | Kite season | The kite from the dunes, frozen at the exact moment it got away again. | reward, `lk-kite-chase` |
| `bubble-dawn` | Bubble dawn | Sunrise through forty bubbles. Each holds a smaller sunrise. One holds Gregory the turtle. | `ap-wallpaper-bubble-dawn` |
| `turbine-sunset` | Turbine sunset | Wind turbines at golden hour with the lens flare at 11. Please do not look directly at the wallpaper. | `sh-wallpaper-turbine-sunset` |
| `dew-leaf` | Dew on a leaf | One droplet on one leaf, magnified until it is the most important thing you have ever seen. | `ga-wallpaper-dew-leaf` |
| `media-dusk` | Media dusk | Billboards at dusk, all saying good evening, none saying to whom. | `md-wallpaper-media-dusk` |
| `cloud-interior` | Inside the Cloud | Soft, humming, and full of holiday photos from 2004 that nobody has opened since. | `tc-wallpaper-cloud-interior` |

### Photo mode

The lens-flare slider goes from 0 to 11. At 11 Pip says "I can't see either. Isn't it wonderful?" and the photo saves anyway.

## Joke list

### Boot screen

Shown in order while the title desktop loads (`BOOT_DATA.loading`):

- Applying gloss 37%
- Hydrating icons
- Rendering dolphins
- Inflating bubbles to recommended pressure
- Polishing the sky (1 of 1 skies)
- Calibrating reflections of reflections
- Teaching fish to swim in front of text
- Adding a 4px drop shadow to the horizon
- Checking the Cloud for clouds
- Locating your afternoon
- Applying gloss 99%, three times in a row
- Applying gloss 100%. Sorry about the last three.

### Consent prompt

A dimmed screen and a dialog box shown once before the title desktop. Title "GLOSS". Body: "Do you want to allow GLOSS to make changes to your afternoon?" Two buttons: "Allow" and "Allow". Both continue. Neither is the default.

### Pause menu

Buttons: Resume, Settings, Photo mode, Minimize, Quit to desktop. Minimize does nothing except make Pip comment:

- "You pressed Minimize. I've minimized my expectations."
- "That button has never done anything. I keep it for emotional reasons."
- "Minimized to the tray. There is no tray. There was never a tray."
- "I can't minimize the city. I did make my fins a little smaller. Out of respect."

### Pip

Pools by situation in `PIP_LINES_DATA`. Highlights:

- Falling: "It looks like you are falling. Would you like help with that?" and "Would you like me to read the ground's terms of service before you arrive?"
- Stopped: "Idle syncers lose 3% shine per second. I made that number up, but it sounds right."
- High speed: "You're going fast! Would you like me to make it faster? I can't. But would you like me to?"
- Strike: "A Flattener touched you! It said sorry. They always say sorry."
- Idle: "Fun fact: I was version 1.0. I am still version 1.0. Everything else just kept going."
- Idle, foreshadowing: "I'm not on any lists. Why do you ask? Nobody asked. Great. Look at the bay."
- Cloud: "It looks like you are about to make a difficult decision. Would you like help with that? No. I am sitting this one out. Big dolphin moment."

### Citizens

Glossy, warm and specific:

- "That tank has a turtle named Gregory. Gregory has seen things."
- "The maglev hums a B-flat. I've been humming the harmony for eleven years."
- "The ferns grew reflections last spring. We don't talk about it. We just water them."
- "The billboards used to say good morning to you by name. Mine spelled it wrong. I loved it."

Flat, as toast notifications:

- "Fish: 0 items."
- "Reminder: You had a feeling here once. (Dismiss)"
- "You have 1 new memory. It has been archived."
- "Your reflection has been removed for performance."
- "Holiday (2004): Deleted to free up space."
- "Good morning, User."

### Running gags

- Gregory the turtle is 41 and has seen four rebrands.
- Every fan in the lighthouse has a name. Gerald is loud because Gerald cares.
- Dash's grey Clarity jacket outlives Dash's Clarity contract.
- Plain's numbers: nine minutes for a tram reflection, four hundred megabytes per bubble (Pip: "four hundred and twelve").
- The fern called Kevin, named in chapter 3, forgotten by chapter 4, remembered only by Dash.
- "Applying gloss 37%" comes back as Pip's last line in the Fork ending.

## Level contracts

Each area builder must provide these ids exactly. Trigger kind is 'event' unless noted. Reach triggers fire `trigger/entered` with the trigger id; dialogue triggers also set `event`. Each delivery needs one `orb-pickup` and one `orb-dropoff` with that `deliveryId`. Routes are `time-trial` (or `fast-line` for the main run) with the given par; ghost routes need a Dash ghost recorded. NPCs with a `dialogueId` must emit `interact` with event `talk:<dialogueId>`. NPCs with an `ambientId` ask `ambientLine(ambientId, flat)` using the gloss field under them.

NPCs that offer a quest emit `interact` with event `quest:<questId>` while `availableQuests()` includes that quest, and `talk:<dialogueId>` otherwise. Pip-given quests have no NPC and start on their first objective.

Fish, gadget and wallpaper quests open with a skill gate. A gate trigger must sit where only the named skill reaches it: a ledge only a surf reaches, a duct only a crouch-jump fits, a gap only full speed clears. A gate route is a short `time-trial` that needs the skill to finish under par. Place the collectible past the gate.

### lagoon-key

| Kind | Id | Notes |
| --- | --- | --- |
| trigger | `lk-dock-gate` | reach objective of `main-first-sync` |
| trigger | `lk-filter-1` | reach objective of `lk-water-filters` |
| trigger | `lk-filter-2` | reach objective of `lk-water-filters` |
| trigger | `lk-filter-3` | reach objective of `lk-water-filters` |
| trigger | `lk-kite-dune-1` | reach objective of `lk-kite-chase` |
| trigger | `lk-kite-dune-2` | reach objective of `lk-kite-chase` |
| trigger | `lk-kite-landing` | reach objective of `lk-kite-chase` |
| trigger | `lk-turbine-1-top` | reach objective of `lk-turbine-relaunch` |
| trigger | `lk-turbine-2-top` | reach objective of `lk-turbine-relaunch` |
| trigger | `lk-turbine-3-top` | reach objective of `lk-turbine-relaunch` |
| trigger | `lk-confident-clock-ledge` | skill gate of `lk-gadget-confident-clock`: place it where only ladder reaches |
| trigger | `lk-glass-guppy-sandbar` | skill gate of `fish-glass-guppy`: place it where only run reaches |
| trigger | `lk-lighthouse-door` | kind 'event', event `talk:ada-clarity-news` |
| delivery | `lk-first-orb` | orb-pickup and orb-dropoff, par 60s (`main-first-sync`) |
| delivery | `lk-ferry-north` | orb-pickup and orb-dropoff, par 40s (`lk-orb-ferry`) |
| delivery | `lk-ferry-south` | orb-pickup and orb-dropoff, par 45s (`lk-orb-ferry`) |
| route | `lk-dune-loop` | par 38s, Dash ghost (`lk-trial-dune-loop`) |
| fish | `glass-guppy` | fish entity |
| gadget | `confident-clock` | gadget entity |
| npc | `npc-ada` | characterId `ada`, dialogueId `ada-wake-up`, offers `lk-orb-ferry` |
| npc | `npc-ada-lamp-room` | characterId `ada`, dialogueId `ada-hub-idle`, offers `lk-turbine-relaunch` |
| npc | `npc-kite-owner` | characterId `citizen`, dialogueId `lk-kite-owner`, ambientId `lk-citizens`, offers `lk-kite-chase` |
| npc | `npc-pier-regular` | characterId `citizen`, ambientId `lk-citizens` |
| npc | `npc-ada-boardwalk` | characterId `ada`, offers `lk-water-filters` |
| npc | `npc-dash-dunes` | characterId `dash`, offers `lk-trial-dune-loop` |
| npc | `npc-mika-tank` | characterId `mika`, dialogueId `mika-shop-idle`, offers `fish-glass-guppy` |

Interact events: `talk:ada-wake-up`, `talk:ada-hub-idle`, `talk:lk-kite-owner`, `talk:mika-shop-idle`, `quest:lk-orb-ferry`, `quest:lk-turbine-relaunch`, `quest:lk-kite-chase`, `quest:lk-water-filters`, `quest:lk-trial-dune-loop`, `quest:fish-glass-guppy`, `talk:ada-clarity-news`.

### aquarium-plaza

| Kind | Id | Notes |
| --- | --- | --- |
| trigger | `ap-arrival` | reach objective of `main-plaza-reboot` |
| trigger | `ap-chrome-clownfish-ledge` | skill gate of `fish-chrome-clownfish`: place it where only surf reaches |
| trigger | `ap-bevel-tetra-duct` | skill gate of `fish-bevel-tetra`: place it where only crouch-jump reaches |
| trigger | `ap-bubble-dawn-ledge` | skill gate of `ap-wallpaper-bubble-dawn`: place it where only air-strafe reaches |
| trigger | `ap-weather-gadget-ledge` | skill gate of `ap-gadget-weather`: place it where only surf reaches |
| delivery | `ap-kiosk-refill` | orb-pickup and orb-dropoff, par 50s (`ap-kiosk-refill`) |
| route | `ap-tank-ring` | par set by level, Dash ghost (`ap-trial-tank-ring`) |
| fish | `chrome-clownfish` | fish entity |
| fish | `bevel-tetra` | fish entity |
| gadget | `weather-gadget` | gadget entity |
| wallpaper | `bubble-dawn` | wallpaper entity |
| npc | `npc-plain-billboard` | characterId `plain`, dialogueId `plain-first-contact` |
| npc | `npc-mika` | characterId `mika`, dialogueId `mika-meet`, offers `fish-chrome-clownfish` |
| npc | `npc-mika-bench` | characterId `mika`, offers `fish-bevel-tetra` |
| npc | `npc-dash-plaza` | characterId `dash`, dialogueId `dash-race-chat-1`, offers `ap-trial-tank-ring` |
| npc | `npc-lunch-crowd` | characterId `citizen`, ambientId `ap-citizens`, offers `ap-kiosk-refill` |
| npc | `npc-fountain-kid` | characterId `citizen`, ambientId `ap-citizens` |

Interact events: `talk:plain-first-contact`, `talk:mika-meet`, `talk:dash-race-chat-1`, `quest:fish-chrome-clownfish`, `quest:fish-bevel-tetra`, `quest:ap-trial-tank-ring`, `quest:ap-kiosk-refill`.

### skyrail-heights

| Kind | Id | Notes |
| --- | --- | --- |
| trigger | `sh-arrival` | reach objective of `main-skyrail-run` |
| trigger | `sh-gradient-koi-ledge` | skill gate of `fish-gradient-koi`: place it where only air-strafe reaches |
| delivery | `sh-rooftop-relay` | orb-pickup and orb-dropoff, par 55s (`sh-rooftop-relay`) |
| delivery | `sh-antenna-orb` | orb-pickup and orb-dropoff, par 70s (`sh-antenna-boost`) |
| route | `sh-bubble-trail` | par 120s (`main-skyrail-run`) |
| route | `sh-maglev-sprint` | par set by level, Dash ghost (`sh-trial-maglev-sprint`) |
| route | `sh-turbine-sunset-line` | par 45s, short route skill gate (`sh-wallpaper-turbine-sunset`) |
| route | `sh-mood-meter-vents` | par 20s, short bhop skill gate (`sh-gadget-mood-meter`) |
| fish | `gradient-koi` | fish entity |
| gadget | `mood-meter` | gadget entity |
| wallpaper | `turbine-sunset` | wallpaper entity |
| npc | `npc-plain-screen` | characterId `plain`, dialogueId `plain-skyrail-broadcast` |
| npc | `npc-dash-skyrail` | characterId `dash`, dialogueId `dash-taunt-skyrail`, offers `sh-trial-maglev-sprint` |
| npc | `npc-ada-antenna` | characterId `ada`, offers `sh-antenna-boost` |
| npc | `npc-mika-koi` | characterId `mika`, offers `fish-gradient-koi` |
| npc | `npc-commuter` | characterId `citizen`, ambientId `sh-citizens`, offers `sh-rooftop-relay` |
| npc | `npc-tomato-grower` | characterId `citizen`, ambientId `sh-citizens`, offers `sh-wallpaper-turbine-sunset` |

Interact events: `talk:plain-skyrail-broadcast`, `talk:dash-taunt-skyrail`, `quest:sh-trial-maglev-sprint`, `quest:sh-antenna-boost`, `quest:fish-gradient-koi`, `quest:sh-rooftop-relay`, `quest:sh-wallpaper-turbine-sunset`.

### greenhouse-arcology

| Kind | Id | Notes |
| --- | --- | --- |
| trigger | `ga-atrium` | reach objective of `main-greenhouse-climb` |
| trigger | `ga-canopy` | reach objective of `main-greenhouse-climb` |
| trigger | `ga-dropshadow-pufferfish-shelf` | skill gate of `fish-dropshadow-pufferfish`: place it where only crouch-jump reaches |
| trigger | `ga-reflection-axolotl-ledge` | skill gate of `fish-reflection-axolotl`: place it where only ladder reaches |
| trigger | `ga-dew-leaf-ledge` | skill gate of `ga-wallpaper-dew-leaf`: place it where only air-strafe reaches |
| trigger | `ga-canopy-radio` | kind 'event', event `talk:ada-deprecation-list` |
| delivery | `ga-seed-vault` | orb-pickup and orb-dropoff, par 65s (`ga-seed-vault`) |
| route | `ga-vine-climb` | par set by level, Dash ghost (`ga-trial-vine-climb`) |
| route | `ga-sticky-note-line` | par 40s, short route skill gate (`ga-gadget-sticky-note`) |
| fish | `dropshadow-pufferfish` | fish entity |
| fish | `reflection-axolotl` | fish entity |
| gadget | `sticky-note` | gadget entity |
| wallpaper | `dew-leaf` | wallpaper entity |
| npc | `npc-dash-greenhouse` | characterId `dash`, dialogueId `dash-defects`, offers `ga-trial-vine-climb` |
| npc | `npc-mika-greenhouse` | characterId `mika`, offers `fish-dropshadow-pufferfish` |
| npc | `npc-mika-tower` | characterId `mika`, offers `fish-reflection-axolotl` |
| npc | `npc-gardener` | characterId `citizen`, dialogueId `ga-gardener`, ambientId `ga-citizens`, offers `ga-wallpaper-dew-leaf` |
| npc | `npc-mist-tender` | characterId `citizen`, ambientId `ga-citizens`, offers `ga-seed-vault` |

Interact events: `talk:dash-defects`, `talk:ga-gardener`, `quest:ga-trial-vine-climb`, `quest:fish-dropshadow-pufferfish`, `quest:fish-reflection-axolotl`, `quest:ga-wallpaper-dew-leaf`, `quest:ga-seed-vault`, `talk:ada-deprecation-list`.

### media-district

| Kind | Id | Notes |
| --- | --- | --- |
| trigger | `md-arrival` | reach objective of `main-media-blackout` |
| trigger | `md-uplink` | reach objective of `main-media-blackout` |
| trigger | `md-lens-flare-angelfish-ledge` | skill gate of `fish-lens-flare-angelfish`: place it where only surf reaches |
| trigger | `md-captain-gap` | skill gate of `fish-captain`: place it where only speed reaches |
| trigger | `md-media-dusk-ledge` | skill gate of `md-wallpaper-media-dusk`: place it where only surf reaches |
| trigger | `md-photo-slideshow-catwalk` | skill gate of `md-gadget-slideshow`: place it where only run reaches |
| delivery | `md-breaking-news` | orb-pickup and orb-dropoff, par 40s (`md-breaking-news`) |
| route | `md-headline-loop` | par set by level, Dash ghost (`md-trial-headline`) |
| fish | `lens-flare-angelfish` | fish entity |
| fish | `captain` | fish entity |
| gadget | `photo-slideshow` | gadget entity |
| wallpaper | `media-dusk` | wallpaper entity |
| npc | `npc-plain` | characterId `plain`, dialogueId `plain-face-to-face` |
| npc | `npc-dash-media` | characterId `dash`, dialogueId `dash-returns`, offers `md-trial-headline` |
| npc | `npc-mika-media` | characterId `mika`, dialogueId `mika-captain`, offers `fish-captain` |
| npc | `npc-mika-billboard` | characterId `mika`, offers `fish-lens-flare-angelfish` |
| npc | `npc-anchor` | characterId `citizen`, ambientId `md-citizens`, offers `md-breaking-news` |
| npc | `npc-billboard-fan` | characterId `citizen`, ambientId `md-citizens`, offers `md-wallpaper-media-dusk` |

Interact events: `talk:plain-face-to-face`, `talk:dash-returns`, `talk:mika-captain`, `quest:md-trial-headline`, `quest:fish-captain`, `quest:fish-lens-flare-angelfish`, `quest:md-breaking-news`, `quest:md-wallpaper-media-dusk`.

### the-cloud

| Kind | Id | Notes |
| --- | --- | --- |
| trigger | `tc-ascent` | reach objective of `main-the-cloud` |
| trigger | `tc-server-hall` | kind 'event', event `talk:pip-confession` |
| route | `tc-gauntlet` | par 150s (`main-the-cloud`) |
| route | `tc-cloud-interior-packets` | par 25s, short bhop skill gate (`tc-wallpaper-cloud-interior`) |
| wallpaper | `cloud-interior` | wallpaper entity |
| npc | `npc-council-ada` | characterId `ada`, dialogueId `final-council` |
| npc | `npc-council-plain` | characterId `plain`, dialogueId `final-council` |
| npc | `npc-echo` | characterId `citizen`, ambientId `tc-echoes` |

Interact events: `talk:final-council`, `talk:pip-confession`.

## Terminal mode

`npx gloss` plays in the terminal; the browser build moved behind `npx gloss --web`. Both run the same `GameSession`, levels, story and save format, so a route time or a choice means the same thing in either. The terminal draws the world in half-block truecolor at about 160 by 96 pixels. Flat surfaces go greyscale with dark outlines and glossy ones get the Aero gradient and a specular highlight, so the repaint still reads at that size. Flatteners are grey squares with one eye.

Sound is cut in the terminal. The only noise is an optional bell on checkpoints and finishes, off by default. Pip, dialogue, the boot screen and the consent prompt with two Allow buttons all keep their jokes.
