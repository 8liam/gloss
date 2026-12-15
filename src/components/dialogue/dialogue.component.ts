import type { CharacterId } from '../../lib/contracts';
import { enableArrowNav, h } from '../shared/dom';
import { typewriterCount } from '../shared/ui-format';
import { DIALOGUE_CHARS_PER_SECOND, DIALOGUE_HOLD_MS, DIALOGUE_LABELS, DIALOGUE_READ_MS_PER_CHAR, SPEAKERS } from './dialogue.config';
import type { DialogueChoice, DialogueProps, DialogueView } from './dialogue.types';
import './dialogue.css';

interface Line {
  speaker: CharacterId;
  text: string;
}

interface PendingChoice {
  dialogueId: string;
  choice: DialogueChoice;
}

let choiceCount = 0;

/** Subtitle and dialogue box with a typewriter, a per-speaker name plate and an optional end-of-dialogue choice. */
export function createDialogue(props: DialogueProps): DialogueView {
  const plate = h('span', { class: 'dialogue__plate' });
  const visible = h('span', { class: 'dialogue__typed', attrs: { 'aria-hidden': 'true' } });
  const full = h('span', { class: 'visually-hidden' });
  const text = h('p', { class: 'dialogue__text' }, visible, full);
  const next = h('span', { class: 'dialogue__next', attrs: { 'aria-hidden': 'true', title: DIALOGUE_LABELS.advance } });
  const choiceBox = h('div', { class: 'dialogue__choice' });
  choiceBox.hidden = true;
  // Arrows and Enter belong to the choice while it is open, not to the game behind it.
  choiceBox.addEventListener('keydown', (event) => event.stopPropagation());
  const root = h('div', { class: 'dialogue glass', attrs: { role: 'log', 'aria-live': 'polite', 'data-testid': 'dialogue' } }, plate, text, next, choiceBox);
  root.hidden = true;

  const queue: Line[] = [];
  let current: Line | null = null;
  let started = 0;
  let raf = 0;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  /** Dialogue the lines on screen belong to. Cleared once it ends. */
  let activeId: string | undefined;
  let pending: PendingChoice | null = null;
  let choiceOpen = false;
  let opener: HTMLElement | null = null;

  const stop = (): void => {
    cancelAnimationFrame(raf);
    if (holdTimer) clearTimeout(holdTimer);
  };

  const closeChoice = (): void => {
    if (!choiceOpen) return;
    choiceOpen = false;
    choiceBox.replaceChildren();
    choiceBox.hidden = true;
    root.classList.remove('has-choice');
    const active = document.activeElement;
    if (opener?.isConnected && (active === null || active === document.body || root.contains(active))) opener.focus({ preventScroll: true });
    opener = null;
  };

  const openChoice = (offer: PendingChoice): void => {
    stop();
    pending = null;
    choiceOpen = true;
    opener = document.activeElement instanceof HTMLElement && !root.contains(document.activeElement) ? document.activeElement : null;
    const promptId = `dialogue-choice-${(choiceCount += 1)}`;
    const list = h('div', { class: 'dialogue__options', attrs: { role: 'group', 'aria-labelledby': promptId } });
    const pick = (value: string): void => {
      const { choiceId } = offer.choice;
      closeChoice();
      current = null;
      activeId = undefined;
      root.hidden = true;
      props.onChoice(choiceId, value);
    };
    for (const option of offer.choice.options) {
      const b = h('button', { class: 'dialogue__option', text: option.label, attrs: { type: 'button', 'data-choice-value': option.value } });
      b.addEventListener('click', () => pick(option.value));
      list.append(b);
    }
    enableArrowNav(list, '.dialogue__option');
    choiceBox.replaceChildren(h('p', { class: 'dialogue__prompt', text: offer.choice.prompt, attrs: { id: promptId } }), list);
    choiceBox.hidden = false;
    root.classList.add('has-choice');
    root.classList.remove('is-done');
    root.hidden = false;
    list.querySelector<HTMLElement>('.dialogue__option')?.focus({ preventScroll: true });
  };

  /** The queue ran dry: offer the choice if there is one, otherwise the dialogue is over. */
  const drained = (): void => {
    if (pending) {
      openChoice(pending);
      return;
    }
    root.hidden = true;
    const endedId = activeId;
    activeId = undefined;
    if (endedId !== undefined) props.onEnded(endedId);
  };

  const finishLine = (): void => {
    if (!current) return;
    stop();
    visible.textContent = current.text;
    root.classList.add('is-done');
    if (queue.length === 0 && pending) {
      openChoice(pending);
      return;
    }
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
    if (choiceOpen) return;
    current = queue.shift() ?? null;
    if (!current) {
      drained();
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
    push(speaker, line, dialogueId) {
      if (dialogueId !== undefined) activeId = dialogueId;
      queue.push({ speaker, text: line });
      if (!current && !choiceOpen) playNext();
    },
    setChoice(dialogueId, choice) {
      if (choiceOpen) return;
      activeId = dialogueId;
      pending = { dialogueId, choice };
    },
    advance() {
      if (choiceOpen || !current) return;
      if (visible.textContent !== current.text) finishLine();
      else playNext();
    },
    clear() {
      queue.length = 0;
      current = null;
      pending = null;
      activeId = undefined;
      stop();
      closeChoice();
      root.hidden = true;
    },
    destroy() {
      stop();
      closeChoice();
    },
  };
}
