import { button, focusFirst, h, staticSvg } from '../shared/dom';
import { BOOT_BAR_SEGMENTS, BOOT_ORB_SVG, BOOT_TICK_MS, BOOT_PROMPT_ICON_SVG, BOOT_STRINGS, BOOT_TIMING } from './boot.config';
import { bootProgress, formatBootLine } from './boot.logic';
import type { BootProps, BootView } from './boot.types';
import './boot.css';

/** Parody 2007 start-up: orb, status bar, chime slot, then the double-Allow prompt. */
export function createBoot(props: BootProps): BootView {
  const strings = { ...BOOT_STRINGS, ...props.strings };
  const timing = { ...BOOT_TIMING, ...props.timing };
  let finished = false;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;

  const segments = Array.from({ length: BOOT_BAR_SEGMENTS }, () => h('span', { class: 'boot__seg' }));
  const bar = h('div', { class: 'boot__bar', attrs: { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0', 'aria-label': 'Starting up' } }, ...segments);
  const status = h('p', { class: 'boot__status', attrs: { 'aria-live': 'polite' } });
  const stage = h(
    'div',
    { class: 'boot__stage' },
    h('div', { class: 'boot__orb-wrap' }, staticSvg(BOOT_ORB_SVG, 'boot__orb'), h('div', { class: 'boot__orb-reflect', attrs: { 'aria-hidden': 'true' } })),
    h('h1', { class: 'boot__os', text: strings.osName }),
    bar,
    status,
  );
  const root = h('div', { class: 'boot', attrs: { 'data-screen': 'boot' } }, stage);

  const finish = (how: 'allowed' | 'skipped'): void => {
    if (finished) return;
    finished = true;
    destroy();
    props.onDone(how);
  };

  if (props.skippable) {
    const skip = button(strings.skip, 'pill small boot__skip', () => finish('skipped'));
    skip.title = strings.skipHint;
    root.append(skip, h('p', { class: 'boot__hint', text: strings.skipHint }));
  }

  const onKey = (event: KeyboardEvent): void => {
    if (!props.skippable || event.repeat) return;
    if (root.querySelector('.boot__prompt')) return;
    finish('skipped');
  };
  window.addEventListener('keydown', onKey);

  const showPrompt = (): void => {
    if (finished) return;
    props.onChime();
    props.onUiSound('prompt');
    const allowA = button(strings.allow, 'pill', () => allow());
    const allowB = button(strings.allow, 'pill lime', () => allow());
    allowA.dataset['autofocus'] = '';
    const allow = (): void => {
      props.onUiSound('click');
      finish('allowed');
    };
    const titleId = 'boot-prompt-title';
    const prompt = h(
      'div',
      { class: 'boot__dim' },
      h(
        'section',
        { class: 'boot__prompt glass', attrs: { role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': titleId, 'aria-describedby': 'boot-prompt-body' } },
        h('header', { class: 'boot__prompt-title', text: strings.promptTitle, attrs: { id: titleId } }),
        h(
          'div',
          { class: 'boot__prompt-body' },
          staticSvg(BOOT_PROMPT_ICON_SVG, 'boot__prompt-icon'),
          h('div', {}, h('p', { class: 'boot__prompt-q', text: strings.promptBody, attrs: { id: 'boot-prompt-body' } }), h('p', { class: 'boot__prompt-detail', text: strings.promptDetail })),
        ),
        h('footer', { class: 'boot__prompt-actions' }, allowA, allowB),
      ),
    );
    root.append(prompt);
    focusFirst(prompt);
  };

  const start = performance.now();
  const tick = (): void => {
    const p = bootProgress(performance.now() - start, timing.stepMs, strings.status.length);
    status.textContent = formatBootLine(strings.status[p.index] ?? '', p.percent);
    bar.setAttribute('aria-valuenow', String(p.percent));
    const lit = Math.round((p.percent / 100) * BOOT_BAR_SEGMENTS);
    segments.forEach((seg, i) => seg.classList.toggle('is-lit', i < lit));
    if (p.done) {
      clearInterval(ticker);
      holdTimer = setTimeout(showPrompt, timing.holdMs);
    }
  };
  const ticker = setInterval(tick, BOOT_TICK_MS);
  tick();

  function destroy(): void {
    clearInterval(ticker);
    if (holdTimer) clearTimeout(holdTimer);
    window.removeEventListener('keydown', onKey);
  }

  return { root, destroy };
}
