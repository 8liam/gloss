import type { AreaId } from '../../lib/contracts';
import type { District } from '../../lib/game';

export interface DistrictsProps {
  readonly districts: readonly District[];
  /** The area the list is on; its blurb shows under the list. */
  readonly highlighted: AreaId;
  readonly onHighlight: (area: AreaId) => void;
  readonly onPick: (area: AreaId) => void;
}
