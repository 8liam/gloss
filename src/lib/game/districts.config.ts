import type { AreaId } from '../contracts';

/** The six areas in story order: the hub first, then each chapter. Districts menus list them in this order. */
export const DISTRICT_ORDER = [
  'lagoon-key',
  'aquarium-plaza',
  'skyrail-heights',
  'greenhouse-arcology',
  'media-district',
  'the-cloud',
] as const satisfies readonly AreaId[];

/** One line per area, condensed from the chapter paragraphs in DESIGN.md. */
export const DISTRICT_BLURBS = {
  'lagoon-key': 'The hub. Ada, the lighthouse servers and five piers out to the rest of the bay.',
  'aquarium-plaza': 'Curved tank walls are surf ramps. Restore the plaza and the fish wake up.',
  'skyrail-heights': 'The maglev is down. Follow the bubble trail across the rooftops.',
  'greenhouse-arcology': 'A tower of terraces. Crouch-jump up the planters to the canopy.',
  'media-district': 'Half flat already, with the most Flatteners. The hardest run in the bay.',
  'the-cloud': 'The finale. Surf the server space while the world flattens behind you.',
} as const satisfies Record<AreaId, string>;

/** The command line flag that starts free roam in an area. */
export const AREA_FLAG = '--area';

export const DISTRICT_TEXT = {
  /** What free roam is, for the Districts menus and the start toast. One copy for terminal and browser. */
  freeRoam: 'Free roam: every area open, nothing saved to your story.',
  /** Pip, when the player walks into a locked exit. `{area}` and `{quest}` are filled in. */
  lockedByQuest: '{area} is still syncing. Finish "{quest}" and the gate opens. Probably.',
  /** Pip, for a locked area no quest opens. */
  lockedNoQuest: '{area} is still syncing. Ada has the key.',
  missingArea: `${AREA_FLAG} needs an area id.`,
  unknownArea: 'Unknown area "{id}".',
  validAreas: 'Valid ids: {ids}.',
} as const;
