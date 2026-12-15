import { center, drawBox, Listbox, paint, text, widthOf, type Frame, type Rect } from 'tui';
import { UI_STYLES as S } from '../shared/ui.config';
import { MENU_LAYOUT as L } from './menu.config';
import type { MenuProps } from './menu.types';

/** A glass panel centred on the screen. Returns the rect inside its border. */
export function drawPanel(frame: Frame, columns: number, rows: number, title: string): Rect {
  const outer = center(frame.rect, Math.min(frame.rect.columns, columns), Math.min(frame.rect.rows, rows));
  paint(frame, outer, S.panel);
  return drawBox(frame.cells, outer, {
    border: 'rounded',
    style: frame.styles.style(S.border),
    title: ` ${title} `,
    titleStyle: frame.styles.style(S.panelTitle),
  });
}

/**
 * A titled list in a panel. The list's value stays empty, so picking the
 * same item twice fires `onPick` both times.
 */
export function drawMenu<V extends string>(frame: Frame, props: MenuProps<V>): void {
  const lines = props.lines ?? [];
  const widest = Math.max(...props.items.map((i) => widthOf(i.label)), ...lines.map((l) => widthOf(l)), widthOf(props.hint ?? ''));
  const columns = Math.max(L.minColumns, widest + L.padX * 2 + 2);
  const rows = props.items.length + lines.length + (lines.length ? 1 : 0) + (props.hint ? 2 : 0) + L.padY * 2 + 2;
  const inside = drawPanel(frame, columns, rows, props.title);
  let y = inside.y + L.padY;
  for (const line of lines) text(frame, inside.x + L.padX - 1, y++, line, S.panelMuted, inside);
  if (lines.length) y++;
  const list: Rect = { x: inside.x + L.padX - 1, y, columns: inside.columns - (L.padX - 1) * 2, rows: props.items.length };
  Listbox.Root(
    frame,
    {
      id: props.id,
      label: props.title,
      items: props.items,
      value: '',
      onValueChange: (value) => {
        const item = props.items.find((i) => i.value === value);
        if (item) props.onPick(item.value);
      },
    },
    (root) => Listbox.Content(root, list),
  );
  if (props.hint) text(frame, inside.x + L.padX - 1, list.y + list.rows + 1, props.hint, S.panelMuted, inside);
}
