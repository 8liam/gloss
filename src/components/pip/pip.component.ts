import { h, staticSvg } from '../shared/dom';
import { PIP_NAME, PIP_SVG } from './pip.config';
import { pipDuration } from './pip.logic';
import type { PipProps, PipView } from './pip.types';
import './pip.css';

/** Pip in the HUD corner, with a speech bubble that is also a live region. */
export function createPip(props: PipProps): PipView {
  const text = h('p', { class: 'pip__text' });
  const bubble = h('div', { class: 'pip__bubble glass', attrs: { role: 'status', 'aria-live': 'polite', 'data-testid': 'pip-bubble' } }, h('span', { class: 'pip__name', text: PIP_NAME }), text);
  bubble.hidden = true;
  const root = h('div', { class: 'pip' }, bubble, staticSvg(PIP_SVG, 'pip__dolphin'));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let line: string | null = null;

  const hide = (): void => {
    if (timer) clearTimeout(timer);
    bubble.hidden = true;
    root.classList.remove('is-talking');
    line = null;
  };

  return {
    root,
    say(next, durationMs) {
      if (timer) clearTimeout(timer);
      line = next;
      text.textContent = next;
      bubble.hidden = false;
      root.classList.remove('is-talking');
      // Restart the bob animation.
      void root.offsetWidth;
      root.classList.add('is-talking');
      props.onSpeak(next);
      timer = setTimeout(hide, durationMs ?? pipDuration(next));
    },
    current: () => line,
    hide,
    destroy: hide,
  };
}
