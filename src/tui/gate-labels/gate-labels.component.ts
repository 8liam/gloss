import { text, widthOf, type Frame, type Rect } from 'tui';
import { districtName } from '../../lib/game';
import type { SceneView } from '../scene-view/scene-view.component';
import { UI_STYLES as S } from '../shared/ui.config';
import { GATE_LABELS as G } from './gate-labels.config';
import type { GateLabel } from './gate-labels.types';

/** A sign over each area exit in view, with the area's name; locked exits say so. Far labels draw first, so near ones win. */
export function drawGateLabels(frame: Frame, rect: Rect, view: SceneView, gates: readonly GateLabel[]): void {
  const placed = gates.flatMap((gate) => {
    const cell = view.cellOf(rect, gate.exit.x, gate.exit.top + G.lift, gate.exit.z, G.maxDistance);
    return cell ? [{ gate, cell }] : [];
  });
  placed.sort((a, b) => b.cell.depth - a.cell.depth);
  for (const { gate, cell } of placed) {
    const label = ` ${(gate.locked ? G.locked : G.open).replace('{area}', districtName(gate.exit.target))} `;
    const x = Math.max(rect.x, Math.min(rect.x + rect.columns - widthOf(label), cell.column - Math.floor(widthOf(label) / 2)));
    text(frame, x, cell.row, label, gate.locked ? S.locked : S.panelAccent, rect);
  }
}
