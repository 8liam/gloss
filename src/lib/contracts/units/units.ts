import { METRES_PER_SOURCE_UNIT, SOURCE_UNITS_PER_METRE } from './units.config';

export function toMetres(sourceUnits: number): number {
  return sourceUnits * METRES_PER_SOURCE_UNIT;
}

export function toSourceUnits(metres: number): number {
  return metres * SOURCE_UNITS_PER_METRE;
}
