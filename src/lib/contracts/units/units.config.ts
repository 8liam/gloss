/**
 * World units.
 *
 * Level data and physics use Source units, as @unsurf/cs-movement does:
 * 1 unit = 1 inch, Y-up. The renderer works in metres. Convert only with
 * these helpers, at the boundary between simulation and presentation.
 */
export const SOURCE_UNITS_PER_METRE = 39.37;
export const METRES_PER_SOURCE_UNIT = 1 / SOURCE_UNITS_PER_METRE;

export function toMetres(sourceUnits: number): number {
  return sourceUnits * METRES_PER_SOURCE_UNIT;
}

export function toSourceUnits(metres: number): number {
  return metres * SOURCE_UNITS_PER_METRE;
}
