import type { TriggerInput } from './aquarium-plaza.types';

/**
 * Reach triggers fire `trigger/entered` with their id. Skill-gate triggers
 * sit where only the named skill gets the hull inside them.
 */
export const triggers: TriggerInput[] = [
  // Main quest: first steps off the ferry gangway.
  { id: 'ap-arrival', kind: 'event', min: [100, 1024, -1256], max: [180, 1224, -744], event: 'ap-arrival' },

  // Surf gate: top of the flattened clownfish tank, 1100u from the nearest higher floor. Only the slide gets there.
  { id: 'ap-chrome-clownfish-ledge', kind: 'event', min: [850, 224, 2400], max: [1150, 420, 2700], event: 'ap-chrome-clownfish-ledge' },
  // Crouch-jump gate: inside the duct, whose floor is 82u up (66u above the bench). Standing jumps top out at 57u.
  { id: 'ap-bevel-tetra-duct', kind: 'event', min: [3940, 120, 2640], max: [4060, 178, 2720], event: 'ap-bevel-tetra-duct' },
  // Air-strafe gate: the bubble column in the pillar's shadow, seen from the diving board. A straight jump hits the pillar or flies
  // wide of the shadow, so only an S-curve gets in. The floor (208) is above any crouch-jump from the basin rim or the lily pad.
  { id: 'ap-bubble-dawn-ledge', kind: 'event', min: [4096, 208, 1448], max: [4240, 600, 1552], event: 'ap-bubble-dawn-ledge' },
  // Surf gate: shark-tank roof, 800u from the weather tower deck. Only the roof curve gets there.
  { id: 'ap-weather-gadget-ledge', kind: 'event', min: [7800, 320, 2350], max: [8300, 500, 2600], event: 'ap-weather-gadget-ledge' },

  // Water: the shark pool and the fountain basin respawn.
  { id: 'shark-pool', kind: 'water', min: [2000, -560, -1800], max: [7200, -240, -200], checkpointId: 'cp-slide-deck' },
  // A miss on the bubble gate lands here, so the basin sends the player back to the foot of the board stairs for another try.
  { id: 'fountain-basin', kind: 'water', min: [3632, -8, 1132], max: [4368, 16, 1868], checkpointId: 'cp-board-stairs' },

  // Back to Lagoon Key: the ferry gangway behind the spawn, and the ferry dock at the west end of the plaza.
  { id: 'ap-exit-gangway', kind: 'area-exit', min: [-800, 1024, -1256], max: [-720, 1300, -744], targetArea: 'lagoon-key' },
  { id: 'ap-exit-ferry-dock', kind: 'area-exit', min: [-800, 0, -150], max: [-600, 200, 550], targetArea: 'lagoon-key' },
];
