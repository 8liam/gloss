import { text, wrap, type Frame } from 'tui';
import { getStoryData } from '../../lib/story';
import { drawPanel } from '../menu/menu.component';
import { UI_STYLES as S } from '../shared/ui.config';
import { CREDITS_LAYOUT as L, CREDITS_TEXT as T } from './credits.config';
import type { CreditsProps } from './credits.types';

/** The ending's title and summary over the last frame. */
export function drawCredits(frame: Frame, props: CreditsProps): void {
  const ending = getStoryData().endings.find((e) => e.ending === props.ending);
  const inside = drawPanel(frame, L.columns, L.rows, ending ? T.heading.replace('{x}', ending.title) : T.unknown);
  const lines = ending ? wrap(ending.summary, inside.columns - 4) : [];
  lines.forEach((line, i) => text(frame, inside.x + 2, inside.y + 1 + i, line, S.panel, inside));
  text(frame, inside.x + 2, inside.y + inside.rows - 3, T.thanks, S.panelAccent, inside);
  text(frame, inside.x + 2, inside.y + inside.rows - 1, T.hint, S.panelMuted, inside);
}
