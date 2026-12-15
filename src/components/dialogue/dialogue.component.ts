import type { CharacterId } from '../../lib/contracts';
import { h } from '../shared/dom';
import { typewriterCount } from '../shared/ui-format';
import { DIALOGUE_CHARS_PER_SECOND, DIALOGUE_HOLD_MS, DIALOGUE_LABELS, DIALOGUE_READ_MS_PER_CHAR, SPEAKERS } from './dialogue.config';
import type { DialogueProps, DialogueView } from './dialogue.types';
import './dialogue.css';

interface Line {
  speaker: CharacterId;
  text: string;
}

/** Subtitle and dialogue box with a typewriter and a per-speaker name plate. */
export function createDialogue(props: DialogueProps): DialogueView {
  const plate = h('span', { class: 'dialogue__plate' });
  const visible = h('span', { class: 'dialogue__typed', attrs: { 'aria-hidden': 'true' } });
  const full = h('span', { class: 'visually-hidden' });
  const text = h('p', { class: 'dialogue__text' }, visible, full);
  const next = h('span', { class: 'dialogue__next', attrs: { 'aria-hidden': 'true', title: DIALOGUE_LABELS.advance } });
  const root = h('div', { class: 'dialogue glass', attrs: { role: 'log', 'aria-live': 'polite', 'data-testid': 'dialogue' } }, plate, text, next);
  root.hidden = true;

  const queue: Line[] = [];
  let current: Line | null = null;
  let started = 0;
  let raf = 0;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;

  const stop = (): void => {
    cancelAnimationFrame(raf);
    if (holdTimer) clearTimeout(holdTimer);
  };

  const finishLine = (): void => {
    if (!current) return;
    stop();
    visible.textContent = current.text;
    root.classList.add('is-done');
    holdTimer = setTimeout(playNext, DIALOGUE_HOLD_MS + current.text.length * DIALOGUE_READ_MS_PER_CHAR);
  };

  const tick = (now: number): void => {
    if (!current) return;
    const count = typewriterCount(current.text, now - started, DIALOGUE_CHARS_PER_SECOND);
    visible.textContent = current.text.slice(0, count);
    if (count >= current.text.length) {
      finishLine();
      return;
    }
    raf = requestAnimationFrame(tick);
  };

  function playNext(): void {
    stop();
    current = queue.shift() ?? null;
    if (!current) {
      root.hidden = true;
      return;
    }
    const style = SPEAKERS[current.speaker];
    plate.textContent = style.name;
    plate.className = `dialogue__plate is-${style.plate}`;
    root.classList.toggle('is-flat', style.plate === 'flat');
    root.classList.remove('is-done');
    full.textContent = `${style.name}: ${current.text}`;
    visible.textContent = '';
    root.hidden = false;
    props.onBlip(current.speaker, current.text);
    started = performance.now();
    raf = requestAnimationFrame(tick);
  }

  return {
    root,
    push(speaker, line) {
      queue.push({ speaker, text: line });
      if (!current) playNext();
    },
    advance() {
      if (!current) return;
      if (visible.textContent !== current.text) finishLine();
      else playNext();
    },
    clear() {
      queue.length = 0;
      current = null;
      stop();
      root.hidden = true;
    },
    destroy: stop,
  };
}
