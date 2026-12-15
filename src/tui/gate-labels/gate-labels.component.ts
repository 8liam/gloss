import { text, widthOf, type Frame, type Rect } from 'tui';
import type { AreaId } from '../../lib/contracts';
import { districtName } from '../../lib/game';
import type { SceneView } from '../scene-view/scene-view.component';
import { UI_STYLES as S } from '../shared/ui.config';
import { GATE_LABELS as G } from './gate-labels.config';
import type { GateLabel } from './gate-labels.types';

/** Label text per lock state and area, built on first use. */
const labels = { open: new Map<AreaId, string>(), locked: new Map<AreaId, string>() };
const labelFor = (gate: GateLabel): string => {
  const cache = gate.locked ? labels.locked : labels.open;
  let label = cache.get(gate.exit.target);
  if (label === undefined) {
    label = ` ${(gate.locked ? G.locked : G.open).replace('{area}', districtName(gate.exit.target))} `;
    cache.set(gate.exit.target, label);
  }
  return label;
};

/** A sign over each area exit in view, with the area's name; locked exits say so. Near labels place first; a farther one that would overlap moves up. */
export function drawGateLabels(frame: Frame, rect: Rect, view: SceneView, gates: readonly GateLabel[]): void {
  const placed = gates.flatMap((gate) => {
    const cell = view.cellOf(rect, gate.exit.x, gate.exit.top + G.lift, gate.exit.z, G.maxDistance);
    return cell ? [{ gate, cell }] : [];
  });
  placed.sort((a, b) => a.cell.depth - b.cell.depth);
  const taken: { row: number; from: number; to: number }[] = [];
  for (const { gate, cell } of placed) {
    const label = labelFor(gate);
    const width = widthOf(label);
    const x = Math.max(rect.x, Math.min(rect.x + rect.columns - width, cell.column - Math.floor(width / 2)));
    const clear = (row: number): boolean => !taken.some((t) => t.row === row && x < t.to && t.from < x + width);
    let row = cell.row;
    for (let shift = 0; shift < G.maxShift && !clear(row); shift++) row--;
    if (row < rect.y || !clear(row)) continue;
    taken.push({ row, from: x, to: x + width });
    text(frame, x, row, label, gate.locked ? S.locked : S.panelAccent, rect);
  }
}
