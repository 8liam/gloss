import { createGlassWindow } from '../glass-window/glass-window.component';
import { button, focusFirst, h } from '../shared/dom';
import { PHOTO_DEFAULTS, PHOTO_EXPOSURE, PHOTO_FLARE_LOUD, PHOTO_FLARE_MAX, PHOTO_FLARE_SAFE_MAX, PHOTO_STRINGS as S } from './photo-mode.config';
import type { PhotoModeProps, PhotoModeView, PhotoState } from './photo-mode.types';
import './photo-mode.css';

export function createPhotoMode(props: PhotoModeProps): PhotoModeView {
  const state: PhotoState = { ...PHOTO_DEFAULTS, ...props.initial };
  const flareCap = (): number => (props.photosensitive?.() ? PHOTO_FLARE_SAFE_MAX : PHOTO_FLARE_MAX);
  /** State as the renderer sees it: flare capped while photosensitive mode is on. */
  const out = (): PhotoState => ({ ...state, lensFlare: Math.min(state.lensFlare, flareCap()) });
  state.lensFlare = Math.min(state.lensFlare, flareCap());
  const changed = (): void => props.onChange(out());

  const flare = h('input', { attrs: { id: 'photo-flare', type: 'range', min: '0', max: String(flareCap()), step: '1', value: String(state.lensFlare) } });
  const flareValue = h('output', { class: 'value photo__flare-value' });
  const eleven = h('p', { class: 'photo__eleven', text: S.eleven, attrs: { 'aria-live': 'polite' } });
  const exposure = h('input', {
    attrs: { id: 'photo-exposure', type: 'range', min: String(PHOTO_EXPOSURE.min), max: String(PHOTO_EXPOSURE.max), step: String(PHOTO_EXPOSURE.step), value: String(state.exposure) },
  });
  const exposureValue = h('output', { class: 'value' });
  const hide = h('input', { class: 'toggle', attrs: { id: 'photo-hide-hud', type: 'checkbox', role: 'switch' } });
  hide.checked = state.hideHud;

  const render = (): void => {
    flareValue.textContent = String(state.lensFlare);
    flareValue.classList.toggle('is-loud', state.lensFlare >= PHOTO_FLARE_LOUD);
    eleven.hidden = state.lensFlare < PHOTO_FLARE_MAX || flareCap() < PHOTO_FLARE_MAX;
    const ev = state.exposure;
    exposureValue.textContent = `${ev > 0 ? '+' : ''}${ev.toFixed(1)} ${S.stops}`;
  };

  flare.addEventListener('input', () => {
    state.lensFlare = Number(flare.value);
    render();
    changed();
    props.onUiSound('slide');
  });
  exposure.addEventListener('input', () => {
    state.exposure = Number(exposure.value);
    render();
    changed();
    props.onUiSound('slide');
  });
  hide.addEventListener('change', () => {
    state.hideHud = hide.checked;
    changed();
    props.onUiSound('click');
  });

  const capture = button(S.capture, 'pill lime photo__capture', () => {
    props.onUiSound('shutter');
    props.onCapture(out());
  });
  capture.dataset['autofocus'] = '';
  const win = createGlassWindow({ title: S.title, className: 'photo', onClose: props.onExit });
  win.body.append(
    h('div', { class: 'field' }, h('label', { text: S.lensFlare, attrs: { for: flare.id } }), flare, flareValue),
    eleven,
    h('div', { class: 'field' }, h('label', { text: S.exposure, attrs: { for: exposure.id } }), exposure, exposureValue),
    h('div', { class: 'field' }, h('label', { text: S.hideHud, attrs: { for: hide.id } }), hide, h('span', { class: 'value' })),
    h('div', { class: 'photo__actions' }, button(S.exit, 'pill small', props.onExit), capture),
  );
  const root = h('div', { class: 'photo-overlay', attrs: { 'data-screen': 'photo' } }, h('div', { class: 'photo__frame', attrs: { 'aria-hidden': 'true' } }), win.root);
  render();
  queueMicrotask(() => focusFirst(win.body));
  return { root, state: out };
}
