import type { AreaExit } from '../../lib/game';

export interface GateLabel {
  readonly exit: AreaExit;
  readonly locked: boolean;
}
