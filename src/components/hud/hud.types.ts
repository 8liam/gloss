import type { SimSnapshot } from '../../lib/contracts';

export interface HudView {
  readonly root: HTMLElement;
  /** Redraw from a snapshot. Call once per rendered frame while the HUD is up. */
  update(snapshot: SimSnapshot): void;
  /** Checkpoint feedback. Photosensitive mode swaps the flash for a static badge. */
  checkpoint(photosensitive: boolean): void;
  /** Interact prompt above the crosshair, e.g. "E  Talk". Null hides it. */
  setPrompt(text: string | null): void;
  /** Current objective under the area panel. Null hides it. */
  setObjective(text: string | null): void;
  destroy(): void;
}

export type GlossLevel = 'flat' | 'low' | 'ok' | 'full';
