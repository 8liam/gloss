import { Listbox, text, truncate, widthOf, type Frame, type Rect } from 'tui';
import { formatTimer } from '../../components/shared/ui-format';
import type { District } from '../../lib/game';
import { drawPanel } from '../menu/menu.component';
import { UI_STYLES as S } from '../shared/ui.config';
import { DISTRICTS_LAYOUT as L, DISTRICTS_TEXT as T } from './districts.config';
import type { DistrictsProps } from './districts.types';

const pad = (value: string, columns: number): string => {
  const cut = truncate(value, columns);
  return cut + ' '.repeat(Math.max(0, columns - widthOf(cut)));
};

/** One list row: name, restored, best time, story status. */
export function districtRow(d: District): string {
  const best = d.bestSeconds === null ? T.noTime : T.best.replace('{x}', formatTimer(d.bestSeconds));
  return `${pad(d.name, L.name)}${pad(T.restored.replace('{x}', String(Math.round(d.restoredPercent))), L.restored)}${pad(best, L.best)}${d.unlocked ? T.open : T.locked}`;
}

/** The Districts screen: every area with its progress, the highlighted one's blurb and unlock rule below. */
export function drawDistricts(frame: Frame, props: DistrictsProps): void {
  const { districts } = props;
  const rows = districts.length + 7 + L.padY * 2 + 2;
  const inside = drawPanel(frame, L.panelColumns, rows, T.title);
  const x = inside.x + L.padX - 1;
  const columns = inside.columns - (L.padX - 1) * 2;
  let y = inside.y + L.padY;
  text(frame, x, y, T.intro, S.panelMuted, inside);
  y += 2;
  const list: Rect = { x, y, columns, rows: districts.length };
  Listbox.Root(
    frame,
    {
      id: 'districts',
      label: T.title,
      items: districts.map((d) => ({ value: d.id, label: districtRow(d) })),
      value: '',
      highlighted: props.highlighted,
      onHighlight: (value) => {
        const d = districts.find((item) => item.id === value);
        if (d) props.onHighlight(d.id);
      },
      onValueChange: (value) => {
        const d = districts.find((item) => item.id === value);
        if (d) props.onPick(d.id);
      },
    },
    (root) => Listbox.Content(root, list),
  );
  y = list.y + list.rows + 1;
  const current = districts.find((d) => d.id === props.highlighted);
  if (current) {
    text(frame, x, y++, truncate(current.blurb, columns), S.panel, inside);
    const rule = current.unlockQuestTitle === null ? T.hub : T.unlocks.replace('{x}', current.unlockQuestTitle);
    text(frame, x, y++, truncate(rule, columns), S.panelAccent, inside);
  }
  text(frame, x, y + 1, T.hint, S.panelMuted, inside);
}
