import { Button, paint, text, widthOf, wrap, type Frame } from 'tui';
import { BOOT_STRINGS } from '../../components/boot/boot.config';
import { drawPanel } from '../menu/menu.component';
import { UI_STYLES as S } from '../shared/ui.config';
import { CONSENT_DIM, CONSENT_HINT, CONSENT_LAYOUT as L } from './consent.config';
import type { ConsentProps } from './consent.types';

/** The consent prompt: a dimmed screen and a dialog with two buttons, "Allow" and "Allow". */
export function drawConsent(frame: Frame, props: ConsentProps): void {
  paint(frame, frame.rect, { bg: CONSENT_DIM });
  const inside = drawPanel(frame, L.columns, L.rows, BOOT_STRINGS.promptTitle);
  const body = wrap(BOOT_STRINGS.promptBody, inside.columns - 4);
  body.forEach((line, i) => text(frame, inside.x + 2, inside.y + 1 + i, line, S.panel, inside));
  const detail = wrap(BOOT_STRINGS.promptDetail, inside.columns - 4);
  detail.forEach((line, i) => text(frame, inside.x + 2, inside.y + 2 + body.length + i, line, S.panelMuted, inside));
  const y = inside.y + inside.rows - 2;
  const total = L.buttonColumns * 2 + L.buttonGap;
  const left = inside.x + Math.floor((inside.columns - total) / 2);
  ['allow-left', 'allow-right'].forEach((id, i) => {
    Button.Root(frame, { id, label: BOOT_STRINGS.allow, onPress: () => props.onAllow() }, (root) =>
      Button.Content(root, { x: left + i * (L.buttonColumns + L.buttonGap), y, columns: L.buttonColumns, rows: 1 }),
    );
  });
  text(frame, inside.x + Math.floor((inside.columns - widthOf(CONSENT_HINT)) / 2), inside.y + inside.rows - 1, CONSENT_HINT, S.panelMuted, inside);
}
