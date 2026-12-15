import type { SimSnapshot } from '../../lib/contracts';

export interface HudView {
  readonly root: HTMLElement;
  /** Redraw from a snapshot. Call once per rendered frame while the HUD is up. */
  update(snapshot: SimSnapshot): void;
  /** Checkpoint feedback. Photosensitive mode swaps the flash for a static badge. */
  checkpoint(photosensitive: boolean): void;
  destroy(): void;
}

export type GlossLevel = 'flat' | 'low' | 'ok' | 'full';
