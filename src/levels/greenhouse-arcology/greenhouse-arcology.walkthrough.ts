import type { WalkthroughInput } from '../../lib/contracts';
import { GA_WALKTHROUGH_WAIT } from './greenhouse-arcology.config';
import { WALKTHROUGH_LINES } from './greenhouse-arcology.walkthrough-lines';

type LegInput = WalkthroughInput['legs'][number];
type StepInput = NonNullable<LegInput['then']>[number];

const talk = (entityId: string): StepInput[] => [
  { kind: 'interact', entityId },
  { kind: 'wait', seconds: GA_WALKTHROUGH_WAIT.talk },
];

function leg(id: string, maxSeconds: number, extra: Partial<Pick<LegInput, 'optional' | 'then'>> = {}): LegInput {
  const line = WALKTHROUGH_LINES[id];
  if (!line) throw new Error(`greenhouse-arcology walkthrough: no line "${id}"`);
  return { id, splineId: id, hints: line.hints, maxSeconds, ...extra };
}

const side = (id: string, maxSeconds: number, then: StepInput[] = []): LegInput => leg(id, maxSeconds, { optional: true, then });

/**
 * Chapter 3 in story order. Main: reach the atrium, hear Dash defect, repaint
 * the flat atrium (restore 60%), climb to the canopy and the radio, surf the
 * roof down. Side content runs hub to hub: the rest of the repaint, pufferfish,
 * axolotl, Dash's vine climb, the sticky note, the seed vault, the dew leaf.
 * Then the pier home.
 */
export const walkthrough: WalkthroughInput = {
  area: 'greenhouse-arcology',
  legs: [
    leg('wt-arrival', 20, { then: talk('npc-dash-greenhouse') }),
    leg('wt-repaint-atrium', 60),
    // No stand-still at the radio: the canopy Flattener picks Wren up at the trellis top, so Ada's call is heard on the move.
    leg('wt-climb', 60),
    leg('wt-roof-descent', 30, { then: [{ kind: 'wait', seconds: GA_WALKTHROUGH_WAIT.talk }] }),

    side('wt-repaint-edges', 40),
    side('wt-pufferfish-mika', 20, talk('npc-mika-greenhouse')),
    side('wt-pufferfish-shelf', 20),
    side('wt-axolotl-mika', 20, talk('npc-mika-tower')),
    side('wt-axolotl-tower', 30),
    side('wt-vine-climb-dash', 20, talk('npc-dash-greenhouse')),
    side('wt-vine-climb-run', 60),
    side('wt-sticky-note-approach', 30),
    side('wt-sticky-note-line', 45),
    side('wt-seed-vault-tender', 20, talk('npc-mist-tender')),
    side('wt-seed-orb', 30),
    // The end gate is reached mid-drop down the shaft: stand still until Wren lands.
    side('wt-seed-vault-run', 75, [{ kind: 'wait', seconds: GA_WALKTHROUGH_WAIT.land }]),
    side('wt-vault-climb', 40, talk('npc-gardener')),
    side('wt-dew-leaf', 30),
    side('wt-dew-leaf-return', 60),

    leg('wt-exit', 20),
  ],
};
