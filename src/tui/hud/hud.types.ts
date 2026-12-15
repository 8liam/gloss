import type { SimSnapshot } from '../../lib/contracts';
import type { Interactable } from '../../lib/game';
import type { Toast } from '../../lib/tui/runtime/runtime.types';

export interface HudProps {
  readonly snapshot: SimSnapshot;
  readonly objective: string | null;
  readonly toasts: readonly Toast[];
  readonly interact: Interactable | null;
  readonly cruise: boolean;
  /** Frames per second the terminal got, or 0 when unknown. */
  readonly fps: number;
}
