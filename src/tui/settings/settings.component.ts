import { text, truncate, type Frame } from 'tui';
import { LOCKED_PHYSICS_ROWS, MOVEMENT_SETTINGS } from '../../lib/contracts';
import { drawPanel } from '../menu/menu.component';
import { UI_STYLES as S, UI_THEME } from '../shared/ui.config';
import { SETTINGS_LABELS, SETTINGS_LAYOUT as L, SETTINGS_ROW_IDS, SETTINGS_TEXT as T } from './settings.config';
import { rowValue } from './settings.logic';
import type { SettingsProps } from './settings.types';

/** Editable rows with Left/Right, then the locked physics rows. Keys live in the app. */
export function drawSettings(frame: Frame, props: SettingsProps): void {
  const rows = SETTINGS_ROW_IDS.length + LOCKED_PHYSICS_ROWS.length + 6;
  const inside = drawPanel(frame, L.columns, rows, T.title);
  const valueX = inside.x + L.labelColumns;
  let y = inside.y + 1;
  SETTINGS_ROW_IDS.forEach((id, i) => {
    const active = i === props.row;
    const style = active ? UI_THEME.highlight : S.panel;
    const line = truncate(SETTINGS_LABELS[id], L.labelColumns - 3).padEnd(L.labelColumns - 2);
    text(frame, inside.x + 1, y, ` ${line}`, style, inside);
    text(frame, valueX, y, active ? `< ${rowValue(id, props.model)} >` : `  ${rowValue(id, props.model)}`, active ? S.panelAccent : S.panel, inside);
    y++;
  });
  y++;
  text(frame, inside.x + 2, y++, T.physics, S.panelMuted, inside);
  for (const row of LOCKED_PHYSICS_ROWS) {
    text(frame, inside.x + 2, y, truncate(row.label, L.labelColumns - 3), S.locked, inside);
    text(frame, valueX, y, `  ${String(MOVEMENT_SETTINGS[row.key])}  ${T.lock}`, S.locked, inside);
    y++;
  }
  text(frame, inside.x + 2, inside.y + inside.rows - 1, T.hint, S.panelMuted, inside);
}
