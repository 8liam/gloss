import { drawBox, Listbox, paint, text, widthOf, wrap, type Frame, type Rect } from 'tui';
import { SPEAKER_NAMES } from '../hud/hud.config';
import { UI_STYLES as S } from '../shared/ui.config';
import { DIALOGUE_LAYOUT as L, DIALOGUE_TEXT as T } from './dialogue.config';
import type { DialogueBoxProps } from './dialogue.types';

/** The dialogue box along the bottom: one line at a time, then the choice as a list. */
export function drawDialogue(frame: Frame, props: DialogueBoxProps): void {
  const { view } = props;
  const columns = Math.min(L.maxColumns, frame.rect.columns - L.margin * 2);
  const choiceRows = view.choice ? view.choice.options.length + 1 : 0;
  const rows = L.textRows + choiceRows + 4;
  const outer: Rect = { x: Math.floor((frame.rect.columns - columns) / 2), y: Math.max(0, frame.rect.rows - rows - 1), columns, rows };
  paint(frame, outer, S.panel);
  const inside = drawBox(frame.cells, outer, {
    border: 'rounded',
    style: frame.styles.style(S.border),
    title: ` ${SPEAKER_NAMES[view.speaker]} `,
    titleStyle: frame.styles.style(S.panelTitle),
  });
  const counter = T.counter.replace('{i}', String(view.index + 1)).replace('{n}', String(view.count));
  text(frame, inside.x + inside.columns - widthOf(counter) - 1, outer.y, counter, S.panelMuted);
  const lines = wrap(view.text, inside.columns - 2).slice(0, L.textRows);
  lines.forEach((line, i) => text(frame, inside.x + 1, inside.y + i, line, S.panel, inside));
  let y = inside.y + L.textRows;
  const choice = view.choice;
  if (choice) {
    text(frame, inside.x + 1, y++, choice.prompt, S.panelAccent, inside);
    const list: Rect = { x: inside.x + 1, y, columns: inside.columns - 2, rows: choice.options.length };
    Listbox.Root(
      frame,
      {
        id: `choice-${choice.choiceId}`,
        label: choice.prompt,
        items: choice.options,
        value: '',
        onValueChange: (value) => props.onChoose(value),
      },
      (root) => Listbox.Content(root, list),
    );
    y += choice.options.length;
  }
  const hint = choice ? T.choose : view.index + 1 < view.count ? T.next : T.close;
  text(frame, inside.x + 1, Math.min(y, inside.y + inside.rows - 1), hint, S.panelMuted, inside);
}
