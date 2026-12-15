import {
  ACTION_IDS,
  ANTIALIAS_MODES,
  COLOURBLIND_MODES,
  DEFAULT_KEYBINDS,
  GRAPHICS_PRESETS,
  LOCKED_PHYSICS_ROWS,
  MOVEMENT_SETTINGS,
  type ActionId,
  type GameSettings,
} from '../../lib/contracts';
import { createGlassWindow } from '../glass-window/glass-window.component';
import { button, enableArrowNav, focusFirst, h, staticSvg } from '../shared/dom';
import { keyLabel } from '../shared/ui-format';
import {
  A11Y_TOGGLES,
  ACTION_LABELS,
  ANTIALIAS_LABELS,
  AUDIO_SLIDERS,
  CAPTURE_CANCEL_CODE,
  CAPTURE_IGNORED_CODES,
  COLOURBLIND_LABELS,
  GRAPHICS_PRESET_VALUES,
  GRAPHICS_SLIDERS,
  GRAPHICS_TOGGLES,
  LOCK_SVG,
  PHYSICS_NOTE_ID,
  PRESET_LABELS,
  SENSITIVITY_SLIDER,
  SETTINGS_LABELS as L,
  SETTINGS_TABS,
  SETTINGS_TITLE,
  VOLUME_SLIDER,
} from './settings.config';
import { formatLockedValue, rebind } from './settings.logic';
import type { SettingsProps, SettingsTabId, SettingsView, SliderSpec } from './settings.types';
import './settings.css';

type Sync = (settings: GameSettings) => void;

const isIgnoredCode = (code: string): boolean => (CAPTURE_IGNORED_CODES as readonly string[]).includes(code);

let fieldId = 0;
const nextId = (): string => `settings-field-${(fieldId += 1)}`;

/** Settings window: five tabs, writes through the settings store, physics read-only. */
export function createSettings(props: SettingsProps): SettingsView {
  const { store } = props;
  const syncs: Sync[] = [];
  let stopCapture: (() => void) | null = null;
  /** Polite live region: the swap message is read out, not just shown. */
  const liveRegion = h('div', { class: 'visually-hidden', attrs: { role: 'status', 'aria-live': 'polite', 'data-testid': 'settings-live' } });
  const announce = (message: string): void => {
    liveRegion.textContent = '';
    // Re-set on the next tick so repeated identical messages are announced again.
    setTimeout(() => (liveRegion.textContent = message), 0);
  };

  const field = (label: string, control: HTMLElement, value?: HTMLElement, hint?: string): HTMLElement => {
    const id = control.id || nextId();
    control.id = id;
    const labelEl = h('label', { attrs: { for: id } }, h('span', { class: 'settings__label', text: label }));
    if (hint) labelEl.append(h('span', { class: 'settings__hint', text: hint }));
    return h('div', { class: 'field' }, labelEl, control, value ?? h('span', { class: 'value' }));
  };

  const slider = (label: string, spec: SliderSpec, read: (s: GameSettings) => number, write: (v: number) => void): HTMLElement => {
    const input = h('input', { attrs: { type: 'range', min: String(spec.min), max: String(spec.max), step: String(spec.step) } });
    const value = h('output', { class: 'value', attrs: { for: '' } });
    input.addEventListener('input', () => {
      write(Number(input.value));
      props.onUiSound('slide');
    });
    syncs.push((s) => {
      const v = read(s);
      input.value = String(v);
      value.textContent = spec.format(v);
      input.setAttribute('aria-valuetext', spec.format(v));
    });
    return field(label, input, value);
  };

  const toggle = (label: string, read: (s: GameSettings) => boolean, write: (v: boolean) => void, hint?: string): HTMLElement => {
    const input = h('input', { class: 'toggle', attrs: { type: 'checkbox', role: 'switch' } });
    const value = h('span', { class: 'value' });
    input.addEventListener('change', () => {
      write(input.checked);
      props.onUiSound('toggle');
    });
    syncs.push((s) => {
      input.checked = read(s);
      value.textContent = input.checked ? L.on : L.off;
    });
    return field(label, input, value, hint);
  };

  const select = <T extends string>(label: string, options: readonly T[], labels: Record<T, string>, read: (s: GameSettings) => T, write: (v: T) => void): HTMLElement => {
    const el = h('select');
    for (const option of options) el.append(h('option', { text: labels[option], attrs: { value: option } }));
    el.addEventListener('change', () => {
      const picked = options.find((option) => option === el.value);
      if (picked !== undefined) write(picked);
      props.onUiSound('click');
    });
    syncs.push((s) => (el.value = read(s)));
    return field(label, el);
  };

  const section = (...children: HTMLElement[]): HTMLElement => h('div', { class: 'settings__section' }, ...children);
  const resetRow = (onReset: () => void, label: string = L.resetSection): HTMLElement =>
    h('div', { class: 'settings__actions' }, button(label, 'pill small', () => {
      onReset();
      props.onUiSound('click');
    }));

  // Graphics.
  const presetGroup = h('div', { class: 'settings__segmented', attrs: { role: 'radiogroup', 'aria-label': L.preset } });
  for (const preset of GRAPHICS_PRESETS) {
    const b = button(PRESET_LABELS[preset], 'settings__segment', () => {
      store.update('graphics', { preset, ...GRAPHICS_PRESET_VALUES[preset] });
      props.onUiSound('click');
    });
    b.setAttribute('role', 'radio');
    presetGroup.append(b);
    syncs.push((s) => {
      const on = s.graphics.preset === preset;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }
  enableArrowNav(presetGroup, '.settings__segment', 'horizontal');
  const graphics = section(
    h('div', { class: 'field field--wide' }, h('span', { class: 'settings__label', text: L.preset }), presetGroup),
    slider(GRAPHICS_SLIDERS.renderScale.label, GRAPHICS_SLIDERS.renderScale, (s) => s.graphics.renderScale, (v) => store.update('graphics', { renderScale: v })),
    slider(GRAPHICS_SLIDERS.fov.label, GRAPHICS_SLIDERS.fov, (s) => s.graphics.fov, (v) => store.update('graphics', { fov: v })),
    select(L.antialias, ANTIALIAS_MODES, ANTIALIAS_LABELS, (s) => s.graphics.antialias, (v) => store.update('graphics', { antialias: v })),
    ...GRAPHICS_TOGGLES.map((t) => toggle(t.label, (s) => s.graphics[t.key], (v) => store.update('graphics', { [t.key]: v }))),
    slider(GRAPHICS_SLIDERS.lensFlare.label, GRAPHICS_SLIDERS.lensFlare, (s) => s.graphics.lensFlare, (v) => store.update('graphics', { lensFlare: v })),
    resetRow(() => store.reset('graphics')),
  );

  // Controls.
  const keyRows = ACTION_IDS.map((action) => keybindRow(action));
  const controls = section(
    slider(SENSITIVITY_SLIDER.label, SENSITIVITY_SLIDER, (s) => s.input.sensitivity, (v) => store.update('input', { sensitivity: v })),
    toggle(L.invertY, (s) => s.input.invertY, (v) => store.update('input', { invertY: v })),
    h('h3', { class: 'settings__subhead', text: L.keybinds }),
    h('div', { class: 'settings__keys' }, ...keyRows),
    resetRow(() => store.update('input', { keybinds: { ...DEFAULT_KEYBINDS } }), L.resetKeys),
  );

  function keybindRow(action: ActionId): HTMLElement {
    const keyButton = button('', 'settings__key', () => startCapture());
    keyButton.dataset['action'] = action;
    const startCapture = (): void => {
      stopCapture?.();
      keyButton.textContent = `${L.capturing}…`;
      keyButton.classList.add('is-capturing');
      keyButton.setAttribute('aria-live', 'assertive');
      const onKey = (event: KeyboardEvent): void => {
        if (isIgnoredCode(event.code)) {
          // Tab keeps its normal job (focus leaves, blur ends capture). Modifiers are swallowed.
          if (event.code !== 'Tab') event.preventDefault();
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        finish();
        if (event.code !== CAPTURE_CANCEL_CODE && event.code) {
          const binds = store.get().input.keybinds;
          const swapped = ACTION_IDS.find((other) => other !== action && binds[other] === event.code);
          store.update('input', { keybinds: rebind(binds, action, event.code) });
          if (swapped) announce(`${L.swappedWith} ${ACTION_LABELS[swapped]}`);
          props.onUiSound('click');
        }
      };
      const finish = (): void => {
        window.removeEventListener('keydown', onKey, true);
        keyButton.removeEventListener('blur', finish);
        keyButton.classList.remove('is-capturing');
        keyButton.removeAttribute('aria-live');
        stopCapture = null;
        keyButton.textContent = keyLabel(store.get().input.keybinds[action]);
      };
      window.addEventListener('keydown', onKey, true);
      keyButton.addEventListener('blur', finish);
      stopCapture = finish;
    };
    syncs.push((s) => {
      if (!keyButton.classList.contains('is-capturing')) keyButton.textContent = keyLabel(s.input.keybinds[action]);
      keyButton.setAttribute('aria-label', `${ACTION_LABELS[action]}: ${keyLabel(s.input.keybinds[action])}`);
    });
    return h('div', { class: 'settings__key-row' }, h('span', { class: 'settings__label', text: ACTION_LABELS[action] }), keyButton);
  }

  // Audio.
  const audio = section(
    ...AUDIO_SLIDERS.map((a) => slider(a.label, VOLUME_SLIDER, (s) => s.audio[a.key], (v) => store.update('audio', { [a.key]: v }))),
    resetRow(() => store.reset('audio')),
  );

  // Accessibility.
  const accessibility = section(
    ...A11Y_TOGGLES.map((t) => toggle(t.label, (s) => s.accessibility[t.key], (v) => store.update('accessibility', { [t.key]: v }), t.hint)),
    select(L.colourblind, COLOURBLIND_MODES, COLOURBLIND_LABELS, (s) => s.accessibility.colourblind, (v) => store.update('accessibility', { colourblind: v })),
    resetRow(() => store.reset('accessibility')),
  );

  // Physics: read-only.
  const physics = section(
    h('p', { class: 'settings__note', attrs: { id: PHYSICS_NOTE_ID } }, staticSvg(LOCK_SVG, 'settings__lock'), h('span', { text: L.physicsNote })),
    ...LOCKED_PHYSICS_ROWS.map((row) => {
      const raw: unknown = MOVEMENT_SETTINGS[row.key];
      const display = formatLockedValue(raw);
      const control =
        typeof raw === 'boolean'
          ? h('input', { class: 'toggle', attrs: { type: 'checkbox', role: 'switch', disabled: '', 'aria-readonly': 'true' } })
          : h('input', { class: 'settings__locked-input', attrs: { type: 'text', value: display, disabled: '', 'aria-readonly': 'true' } });
      if (control instanceof HTMLInputElement && typeof raw === 'boolean') control.checked = raw;
      const value = h('span', { class: 'value settings__locked-value' }, staticSvg(LOCK_SVG, 'settings__lock'), h('span', { class: 'visually-hidden', text: L.locked }));
      const row_ = field(row.label, control, value);
      row_.classList.add('is-locked');
      row_.setAttribute('data-testid', 'physics-row');
      row_.tabIndex = 0;
      row_.setAttribute('role', 'group');
      row_.setAttribute('aria-label', `${row.label}: ${display}. ${L.locked}`);
      row_.setAttribute('aria-describedby', PHYSICS_NOTE_ID);
      return row_;
    }),
  );

  const panels: Record<SettingsTabId, HTMLElement> = { graphics, controls, audio, accessibility, physics };

  // Tabs.
  const tabList = h('div', { class: 'settings__tabs', attrs: { role: 'tablist', 'aria-label': SETTINGS_TITLE } });
  const tabButtons = new Map<SettingsTabId, HTMLButtonElement>();
  for (const tab of SETTINGS_TABS) {
    const b = button(tab.label, 'settings__tab', () => selectTab(tab.id));
    b.id = `settings-tab-${tab.id}`;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', `settings-panel-${tab.id}`);
    tabButtons.set(tab.id, b);
    tabList.append(b);
    const panel = panels[tab.id];
    panel.id = `settings-panel-${tab.id}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', b.id);
    panel.tabIndex = -1;
  }
  enableArrowNav(tabList, '.settings__tab', 'horizontal');

  const close = (): void => {
    stopCapture?.();
    props.onUiSound('click');
    props.onClose();
  };
  const win = createGlassWindow({ title: SETTINGS_TITLE, className: 'settings', onClose: close, modal: true });
  const panelWrap = h('div', { class: 'settings__panels' }, ...Object.values(panels));
  win.body.append(liveRegion, tabList, panelWrap, h('div', { class: 'settings__footer' }, button(L.done, 'pill lime', close)));
  const root = h('div', { class: 'settings-overlay', attrs: { 'data-screen': 'settings' } }, win.root);

  function selectTab(tab: SettingsTabId): void {
    stopCapture?.();
    for (const [id, b] of tabButtons) {
      const on = id === tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      panels[id].hidden = !on;
    }
    if (tabList.contains(document.activeElement)) tabButtons.get(tab)?.focus();
  }

  const syncAll = (s: GameSettings): void => syncs.forEach((sync) => sync(s));
  syncAll(store.get());
  const unsubscribe = store.subscribe(syncAll);
  selectTab(props.initialTab ?? 'graphics');
  queueMicrotask(() => focusFirst(tabList));

  return {
    root,
    selectTab,
    destroy() {
      stopCapture?.();
      unsubscribe();
      win.destroy();
    },
  };
}
