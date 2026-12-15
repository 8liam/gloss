import type { SimSnapshot } from '../../lib/contracts';
import type { Bearing, Interactable } from '../../lib/game';
import type { Toast } from '../../lib/tui/runtime/runtime.types';

export interface HudProps {
  readonly snapshot: SimSnapshot;
  readonly objective: string | null;
  readonly toasts: readonly Toast[];
  readonly interact: Interactable | null;
  readonly cruise: boolean;
  /** Frames per second the terminal got, or 0 when unknown. */
  readonly fps: number;
  /** Free roam: nothing is saved. */
  readonly freeRoam: boolean;
  /** The area title card, shown for a moment after entering an area. */
  readonly titleCard: { readonly name: string; readonly blurb: string } | null;
  /** Compass toward the active objective or the nearest exit. */
  readonly compass: (Bearing & { readonly label: string }) | null;
}
