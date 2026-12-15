import { h } from '../shared/dom';
import { TOAST_DURATION_MS, TOAST_LEAVE_MS, TOAST_MAX_VISIBLE } from './toasts.config';
import type { ToastsView } from './toasts.types';
import './toasts.css';

/** Notification stack in the top-right corner. Flat toasts are how Clarity talks. */
export function createToasts(): ToastsView {
  const root = h('div', { class: 'toasts', attrs: { role: 'status', 'aria-live': 'polite', 'data-testid': 'toasts' } });

  const remove = (toast: HTMLElement): void => {
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), TOAST_LEAVE_MS);
  };

  return {
    root,
    show(text, options = {}) {
      const variant = options.variant ?? 'aero';
      const toast = h('div', { class: `toast is-${variant}${variant === 'aero' ? ' glass' : ''}` });
      if (variant === 'aero') toast.append(h('span', { class: 'toast__icon orb blue', attrs: { 'aria-hidden': 'true' } }));
      const body = h('div', { class: 'toast__body' });
      if (options.title) body.append(h('strong', { class: 'toast__title', text: options.title }));
      body.append(h('span', { class: 'toast__text', text }));
      toast.append(body);
      root.append(toast);
      while (root.children.length > TOAST_MAX_VISIBLE) root.firstElementChild?.remove();
      setTimeout(() => remove(toast), options.durationMs ?? TOAST_DURATION_MS);
    },
    clear() {
      root.replaceChildren();
    },
  };
}
