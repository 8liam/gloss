import { drawMeter, text, truncate, widthOf, type Frame, type StyleInput } from 'tui';
import { AREA_NAMES, HUD_LABELS } from '../../components/hud/hud.config';
import { PHYSICS_TICK_HZ } from '../../lib/contracts';
import { glossLevel, speedReadout } from '../../components/hud/hud.logic';
import { formatParDelta, formatTimer } from '../../components/shared/ui-format';
import { UI_STYLES as S } from '../shared/ui.config';
import { CONTROLS_HINT_SECONDS, HUD_TEXT, SPEAKER_NAMES } from './hud.config';
import type { HudProps } from './hud.types';

/** Writes ` value ` padded on a panel background; returns the column after it. */
function chip(frame: Frame, x: number, y: number, value: string, style: StyleInput): number {
  return text(frame, x, y, ` ${value} `, style);
}

/** The area's name and blurb, centred in the upper third, as the player arrives. */
function drawTitleCard(frame: Frame, card: { readonly name: string; readonly blurb: string }): void {
  const { columns, rows } = frame.rect;
  const name = `  ${card.name.toUpperCase()}  `;
  const blurb = truncate(card.blurb, Math.max(10, columns - 6));
  const y = Math.floor(rows / 4);
  text(frame, Math.max(0, Math.floor((columns - widthOf(name)) / 2)), y, name, S.panelTitle);
  chip(frame, Math.max(0, Math.floor((columns - widthOf(blurb)) / 2) - 1), y + 1, blurb, S.panel);
}

/** Gloss meter, area and task top left; speed and timer top right; toasts bottom left; prompt centre. */
export function drawHud(frame: Frame, props: HudProps): void {
  const { snapshot: snap, toasts } = props;
  const { columns, rows } = frame.rect;
  const level = glossLevel(snap.glossMeter);
  const x = chip(frame, 0, 0, HUD_LABELS.gloss, S.hudLabel);
  const meterWidth = Math.min(HUD_TEXT.meterWidth, Math.max(4, columns - 40));
  const flat = level === 'flat' || level === 'low';
  drawMeter(frame, { x, y: 0, columns: meterWidth, rows: 1 }, snap.glossMeter, {
    style: flat ? S.meterFlat : S.meterFill,
    track: S.meterTrack,
  });
  chip(frame, x + meterWidth, 0, `${Math.round(snap.glossMeter * 100)}%`, S.hudValue);
  const areaEnd = chip(frame, 0, 1, `${AREA_NAMES[snap.area]}  ${Math.round(snap.restoredPercent)}% ${HUD_LABELS.restored}`, S.hudLabel);
  if (props.freeRoam) chip(frame, areaEnd + 1, 1, HUD_TEXT.freeRoam, S.prompt);
  let left = 2;
  if (props.objective) chip(frame, 0, left++, truncate(HUD_TEXT.task.replace('{x}', props.objective), Math.max(8, columns - 4)), S.panelAccent);
  if (props.compass) {
    const c = props.compass;
    const line = HUD_TEXT.compass.replace('{arrow}', c.arrow).replace('{label}', c.label).replace('{m}', String(c.metres));
    chip(frame, 0, left, truncate(line, Math.max(8, columns - 4)), S.hudValue);
  }
  if (props.titleCard) drawTitleCard(frame, props.titleCard);

  const speed = `${speedReadout(snap.player.speed)} ${HUD_LABELS.speed}`;
  chip(frame, columns - widthOf(speed) - 2, 0, speed, S.hudValue);
  if (snap.timer) {
    const t = snap.timer;
    const label = `${t.kind === 'route' ? HUD_LABELS.route : HUD_LABELS.delivery} ${formatTimer(t.seconds)}  ${HUD_LABELS.par} ${formatTimer(t.parSeconds)} ${formatParDelta(t.seconds, t.parSeconds)}`;
    chip(frame, columns - widthOf(label) - 2, 1, label, S.hudValue);
  }
  let right = 2;
  if (snap.carryingOrb) {
    chip(frame, columns - widthOf(HUD_LABELS.carrying) - 2, right, HUD_LABELS.carrying, S.panelAccent);
    right++;
  }
  if (props.cruise) chip(frame, columns - widthOf(HUD_TEXT.cruise) - 2, right, HUD_TEXT.cruise, S.hudLabel);
  if (snap.strikes > 0) chip(frame, Math.floor(columns / 2) - 4, 0, `${HUD_LABELS.strike} ${snap.strikes}`, S.prompt);

  toasts.forEach((toast, i) => {
    const line = truncate(`${SPEAKER_NAMES[toast.speaker]}: ${toast.text}`, Math.max(10, columns - 4));
    chip(frame, 0, rows - 2 - (toasts.length - 1 - i), line, toast.speaker === 'system' ? S.hudLabel : S.panel);
  });

  if (props.interact) {
    const label = props.interact.kind === 'npc' ? HUD_TEXT.interactTalk : HUD_TEXT.interactUse;
    chip(frame, Math.floor((columns - widthOf(label)) / 2) - 1, Math.floor(rows / 2) + 3, label, S.prompt);
  }
  if (snap.tick < CONTROLS_HINT_SECONDS * PHYSICS_TICK_HZ) {
    const hint = truncate(HUD_TEXT.controls, Math.max(10, columns - 2));
    text(frame, Math.max(0, Math.floor((columns - widthOf(hint)) / 2)), rows - 1, hint, S.panelMuted);
  }
  if (props.fps > 0) {
    const fps = HUD_TEXT.fps.replace('{x}', String(props.fps));
    text(frame, columns - widthOf(fps) - 1, rows - 1, fps, S.panelMuted);
  }
}
