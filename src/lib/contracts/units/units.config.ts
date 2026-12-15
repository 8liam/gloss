/**
 * World units.
 *
 * Level data and physics use Source units, as @unsurf/cs-movement does:
 * 1 unit = 1 inch, Y-up. The renderer works in metres. Convert only with
 * the helpers in units.ts, at the boundary between simulation and presentation.
 */
export const SOURCE_UNITS_PER_METRE = 39.37;
export const METRES_PER_SOURCE_UNIT = 1 / SOURCE_UNITS_PER_METRE;
