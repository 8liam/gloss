import type { AreaId, GraphicsSettings } from '../contracts';

export type GraphicsPreset = GraphicsSettings['preset'];

/** Parsed page query. */
export interface AppQuery {
  /** Free roam straight into this area, skipping boot and title. */
  readonly area: AreaId | null;
  readonly forceWebGL: boolean;
  readonly preset: GraphicsPreset | null;
  readonly fastBoot: boolean;
}

/** How a play session started: the story save, or free roam that never touches it. */
export type PlayMode =
  | { readonly kind: 'story'; readonly start: 'new' | 'continue' }
  | { readonly kind: 'free-roam'; readonly area: AreaId };
