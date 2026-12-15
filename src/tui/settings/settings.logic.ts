import type { TerminalStores } from '../../lib/tui/persistence/stores';
import { TURN_RATE } from '../../lib/tui/persistence/persistence.config';
import { SCENE_VIEW_CONFIG } from '../scene-view/scene-view.config';
import { FOV_RANGE, FOV_STEP, SETTINGS_TEXT } from './settings.config';
import type { SettingsModel, SettingsRowId } from './settings.types';

const onOff = (value: boolean): string => (value ? SETTINGS_TEXT.on : SETTINGS_TEXT.off);
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** The nearest offered render scale to a stored one. */
export function renderScaleIndex(scale: number): number {
  const scales = SCENE_VIEW_CONFIG.renderScales;
  let best = 0;
  scales.forEach((s, i) => {
    if (Math.abs(s - scale) < Math.abs((scales[best] ?? 1) - scale)) best = i;
  });
  return best;
}

export function rowValue(id: SettingsRowId, model: SettingsModel): string {
  const { settings, prefs } = model;
  switch (id) {
    case 'turnRate':
      return String(prefs.turnRate);
    case 'invertPitch':
      return onOff(settings.input.invertY);
    case 'fov':
      return `${settings.graphics.fov}`;
    case 'renderScale':
      return `${Math.round((SCENE_VIEW_CONFIG.renderScales[renderScaleIndex(settings.graphics.renderScale)] ?? 1) * 100)}%`;
    case 'reducedMotion':
      return onOff(!settings.accessibility.motionEffects);
    case 'mouseSteer':
      return onOff(prefs.mouseSteer);
    case 'bell':
      return onOff(prefs.bell);
  }
}

/** Change a row one step left (-1) or right (+1). Toggles flip either way. */
export function adjustRow(id: SettingsRowId, direction: -1 | 1, stores: TerminalStores): void {
  const settings = stores.settings.get();
  const prefs = stores.prefs.get();
  switch (id) {
    case 'turnRate':
      stores.prefs.update({ turnRate: clamp(prefs.turnRate + direction * TURN_RATE.step, TURN_RATE.min, TURN_RATE.max) });
      return;
    case 'invertPitch':
      stores.settings.update('input', { invertY: !settings.input.invertY });
      return;
    case 'fov':
      stores.settings.update('graphics', { fov: clamp(settings.graphics.fov + direction * FOV_STEP, FOV_RANGE.min, FOV_RANGE.max) });
      return;
    case 'renderScale': {
      const scales = SCENE_VIEW_CONFIG.renderScales;
      const index = clamp(renderScaleIndex(settings.graphics.renderScale) + direction, 0, scales.length - 1);
      stores.settings.update('graphics', { renderScale: scales[index] ?? 1 });
      return;
    }
    case 'reducedMotion':
      stores.settings.update('accessibility', { motionEffects: !settings.accessibility.motionEffects });
      return;
    case 'mouseSteer':
      stores.prefs.update({ mouseSteer: !prefs.mouseSteer });
      return;
    case 'bell':
      stores.prefs.update({ bell: !prefs.bell });
      return;
  }
}
