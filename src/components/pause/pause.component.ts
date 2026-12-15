import { createGlassWindow } from '../glass-window/glass-window.component';
import { button, enableArrowNav, focusFirst, h } from '../shared/dom';
import { PAUSE_STRINGS as S } from './pause.config';
import type { PauseProps, PauseView } from './pause.types';
import './pause.css';

export function createPause(props: PauseProps): PauseView {
  const click = (action: () => void) => () => {
    props.onUiSound('click');
    action();
  };
  const win = createGlassWindow({ title: S.title, className: 'pause', onClose: click(props.onResume), modal: true });
  const resume = button(S.resume, 'pill lime menu-item', click(props.onResume));
  resume.dataset['autofocus'] = '';
  const menu = h(
    'nav',
    { class: 'pause__menu', attrs: { 'aria-label': S.title } },
    resume,
    button(S.settings, 'pill menu-item', click(props.onSettings)),
    button(S.minimize, 'pill menu-item', click(props.onMinimize)),
    button(S.quit, 'pill menu-item', click(props.onQuitToTitle)),
  );
  enableArrowNav(menu, '.menu-item');
  win.body.append(h('p', { class: 'pause__subtitle', text: S.subtitle }), menu);
  const root = h('div', { class: 'pause-overlay', attrs: { 'data-screen': 'pause' } }, win.root);
  return { root, focus: () => focusFirst(menu), destroy: win.destroy };
}
