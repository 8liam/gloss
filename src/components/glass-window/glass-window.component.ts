import { button, h, trapFocus } from '../shared/dom';
import { GLASS_WINDOW_CLASSES as C, GLASS_WINDOW_LABELS as L } from './glass-window.config';
import type { GlassWindow, GlassWindowProps } from './glass-window.types';
import './glass-window.css';

let windowCount = 0;

/** A frosted glass window with a tinted title bar. Callers fill `body`. */
export function createGlassWindow(props: GlassWindowProps): GlassWindow {
  windowCount += 1;
  /** Whoever had focus when the window opened gets it back on destroy. */
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const titleId = `glass-window-title-${windowCount}`;
  const titleEl = h('h2', { class: C.title, text: props.title, attrs: { id: titleId } });
  const controls = h('div', { class: C.controls });
  if (props.onMinimize) {
    const onMinimize = props.onMinimize;
    const min = button('', `${C.control} is-min`, () => onMinimize());
    min.setAttribute('aria-label', L.minimize);
    min.title = L.minimize;
    controls.append(min);
  }
  if (props.onClose) {
    const onClose = props.onClose;
    const close = button('', `${C.control} is-close`, () => onClose());
    close.setAttribute('aria-label', L.close);
    close.title = L.close;
    controls.append(close);
  }
  const body = h('div', { class: C.body });
  const attrs: Record<string, string> = { role: 'dialog', 'aria-labelledby': titleId };
  if (props.ariaLabel) attrs['aria-label'] = props.ariaLabel;
  if (props.modal) attrs['aria-modal'] = 'true';
  const root = h('section', { class: `${C.root} ${props.className ?? ''}`.trim(), attrs }, h('header', { class: C.titlebar }, titleEl, controls), body);
  if (props.onClose) {
    const onClose = props.onClose;
    root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    });
  }
  if (props.modal) trapFocus(root);
  return {
    root,
    body,
    titleEl,
    destroy() {
      const active = document.activeElement;
      const lostFocus = active === null || active === document.body || root.contains(active);
      if (opener?.isConnected && lostFocus) opener.focus({ preventScroll: true });
    },
  };
}
