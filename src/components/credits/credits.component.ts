import { button, focusFirst, h } from '../shared/dom';
import { CREDITS_SECTIONS, CREDITS_STRINGS as S, FLAT_CREDITS_SECTIONS } from './credits.config';
import type { CreditsProps, CreditsView } from './credits.types';
import './credits.css';

/** Glossy credits roll, or the flat Update-ending roll set in Inter. */
export function createCredits(props: CreditsProps): CreditsView {
  const flat = props.variant === 'flat';
  const sections = props.sections ?? (flat ? FLAT_CREDITS_SECTIONS : CREDITS_SECTIONS);
  const close = button(S.close, flat ? 'credits__flat-close' : 'pill small credits__close', () => {
    props.onUiSound('click');
    props.onClose();
  });
  const roll = h(
    'div',
    { class: 'credits__roll' },
    ...sections.map((section) =>
      h('section', { class: flat ? 'credits__block' : 'credits__block glass' }, h('h2', { class: 'credits__heading', text: section.heading }), ...section.lines.map((line) => h('p', { class: 'credits__line', text: line }))),
    ),
  );
  close.dataset['autofocus'] = '';
  roll.style.setProperty('--credits-roll-ms', `${S.rollMs}ms`);
  const header = flat
    ? h('header', { class: 'credits__flat-head' }, h('h1', { class: 'credits__flat-title', text: S.flatTitle }), h('p', { class: 'credits__flat-note', text: S.flatFootnote }))
    : h('h1', { class: 'credits__title', text: S.title });
  const root = h(
    'div',
    { class: `credits ${flat ? 'is-flat' : 'is-gloss'}`, attrs: { 'data-screen': flat ? 'credits-flat' : 'credits', role: 'region', 'aria-label': flat ? S.flatTitle : S.title } },
    flat ? null : h('div', { class: 'aurora' }, h('div', { class: 'band b1' }), h('div', { class: 'band b2' }), h('div', { class: 'band b3' })),
    header,
    h('div', { class: 'credits__viewport', attrs: { tabindex: '0' } }, roll),
    close,
  );
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') props.onClose();
  };
  root.addEventListener('keydown', onKey);
  queueMicrotask(() => focusFirst(root));
  return { root, destroy: () => root.removeEventListener('keydown', onKey) };
}
