import { drawMeter, drawShader, text, widthOf, type Frame } from 'tui';
import { BOOT_STRINGS } from '../../components/boot/boot.config';
import { BOOT_DATA } from '../../lib/story/data/boot.data';
import { mix } from '../../lib/tui/render/color';
import { UI_STYLES as S } from '../shared/ui.config';
import { BOOT_GRADIENT, BOOT_LAYOUT, TUI_BOOT_TIMING as T } from './boot.config';
import type { BootProps } from './boot.types';

/** Total boot length in seconds. */
export function bootSeconds(): number {
  return BOOT_DATA.loading.length * T.stepSeconds + T.holdSeconds;
}

/** "Halcyon OS Ultimate Home Premium Basic Edition" boot: status lines and a progress bar. */
export function drawBoot(frame: Frame, props: BootProps): void {
  const { rect } = frame;
  const height = rect.rows * 2;
  drawShader(frame, rect, (_x, y) => mix(BOOT_GRADIENT.top, BOOT_GRADIENT.bottom, y / height));
  const step = Math.min(BOOT_DATA.loading.length - 1, Math.floor(props.elapsed / T.stepSeconds));
  const progress = Math.min(1, props.elapsed / (BOOT_DATA.loading.length * T.stepSeconds));
  const mid = Math.floor(rect.rows / 2);
  const title = BOOT_STRINGS.osName;
  text(frame, Math.max(0, Math.floor((rect.columns - widthOf(title)) / 2)), mid - 3, title, S.bootTitle);
  const status = BOOT_DATA.loading[step] ?? '';
  text(frame, Math.max(0, Math.floor((rect.columns - widthOf(status)) / 2)), mid, status, S.bootText);
  const bar = Math.min(BOOT_LAYOUT.barColumns, rect.columns - 4);
  drawMeter(frame, { x: Math.floor((rect.columns - bar) / 2), y: mid + 2, columns: bar, rows: 1 }, progress, {
    style: S.meterFill,
    track: S.meterTrack,
  });
  if (props.skippable) {
    const hint = BOOT_STRINGS.skipHint;
    text(frame, Math.max(0, Math.floor((rect.columns - widthOf(hint)) / 2)), rect.rows - 2, hint, S.panelMuted);
  }
}
