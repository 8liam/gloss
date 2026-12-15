import type { LevelInput, LevelRoute, MaterialId, Vec3Tuple } from '../../lib/contracts';

type ElementOf<T> = T extends readonly (infer U)[] ? U : never;

export type BrushInput = ElementOf<LevelInput['brushes']>;
export type LadderInput = ElementOf<NonNullable<LevelInput['ladders']>>;
export type EntityInput = ElementOf<LevelInput['entities']>;
export type TriggerInput = ElementOf<NonNullable<LevelInput['triggers']>>;
export type SplineInput = ElementOf<NonNullable<LevelInput['splines']>>;
export type RouteHint = LevelRoute['hints'][number];
export type FlatRegion = ElementOf<NonNullable<LevelInput['glossField']['flatRegions']>>;

/** Brush options shared by the builders. */
export interface BrushOptions {
  readonly id?: string;
  readonly solid?: boolean;
  readonly tags?: string[];
}

/** A run of spline points with hints indexed into this run. Pieces join into routes and legs. */
export interface LinePiece {
  readonly points: Vec3Tuple[];
  readonly hints: RouteHint[];
}

/** Everything one part of the area adds to the level. */
export interface Section {
  readonly brushes: BrushInput[];
  readonly ladders?: LadderInput[];
  readonly entities: EntityInput[];
  readonly triggers?: TriggerInput[];
  readonly splines?: SplineInput[];
  readonly flatRegions?: FlatRegion[];
}

/** Which way a surf ramp's face looks: toward -Z or +Z. */
export type RampSide = 1 | -1;

export interface SurfRampSpec {
  readonly id: string;
  /** X of the deck edge the ramp hangs off. The run goes +X. */
  readonly deckEdgeX: number;
  /** Top of that deck. */
  readonly deckY: number;
  readonly side: RampSide;
  readonly material?: MaterialId;
}
