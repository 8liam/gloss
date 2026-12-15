import type { LevelInput } from '../../lib/contracts';

/** Authoring element types, taken from the level input so builders emit exactly what the schema parses. */
export type BrushInput = LevelInput['brushes'][number];
export type LadderInput = NonNullable<LevelInput['ladders']>[number];
export type EntityInput = LevelInput['entities'][number];
export type TriggerInput = NonNullable<LevelInput['triggers']>[number];
export type SplineInput = NonNullable<LevelInput['splines']>[number];
export type RouteInput = NonNullable<LevelInput['routes']>[number];
export type HintInput = NonNullable<RouteInput['hints']>[number];
export type MaterialId = BrushInput['material'];

export type V3 = [number, number, number];

/** Horizontal axis a surf ramp runs along. */
export type RampAxis = 'x' | 'z';
/** Side the ramp face looks toward (its down-slope side) along the other horizontal axis. */
export type RampFace = 1 | -1;

export interface SurfRampSpec {
  readonly id: string;
  /** Axis the rider travels along. */
  readonly axis: RampAxis;
  /** Extent along the travel axis [from, to]. */
  readonly span: readonly [number, number];
  /** Top edge: [lateral coordinate, height]. Lateral is z for axis 'x', x for axis 'z'. */
  readonly top: readonly [number, number];
  /** Down-slope side along the lateral axis. */
  readonly face: RampFace;
  /** Slope steepness, degrees from horizontal (surf band 46 to 87). */
  readonly angle: number;
  /** Length of the face from top edge to bottom edge, along the slope. */
  readonly slope: number;
  readonly material?: MaterialId;
  readonly tags?: readonly string[];
}

/** Axis-aligned box: [minX, minY, minZ] to [maxX, maxY, maxZ]. */
export interface BoxSpec {
  readonly id?: string;
  readonly min: V3;
  readonly max: V3;
  readonly material: MaterialId;
  readonly solid?: boolean;
  readonly tags?: readonly string[];
}

/** A climbable tower: a solid block with a ladder on one face. */
export interface LadderTowerSpec {
  readonly id: string;
  readonly min: V3;
  readonly max: V3;
  /** Face the ladder sits on, as an outward horizontal unit vector. */
  readonly ladderFace: '+x' | '-x' | '+z' | '-z';
  readonly material: MaterialId;
}
