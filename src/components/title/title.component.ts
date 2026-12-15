import { createGlassWindow } from '../glass-window/glass-window.component';
import { AREA_NAMES } from '../hud/hud.config';
import { button, enableArrowNav, focusFirst, h, staticSvg } from '../shared/dom';
import { FISH_SVG, TITLE_STRINGS as S, WEATHER_SVG } from './title.config';
import { availableWallpapers, fillTemplate, wallpaperFor, wrongTime } from './title.logic';
import type { TitleProps, TitleView, Wallpaper } from './title.types';
import './title.css';

const CLOCK_TICK_MS = 1000;

function wallpaperLayer(wallpaper: Wallpaper): HTMLElement {
  if (wallpaper.recipe.kind === 'aurora') {
    return h('div', { class: 'aurora' }, h('div', { class: 'band b1' }), h('div', { class: 'band b2' }), h('div', { class: 'band b3' }), h('div', { class: 'band b4' }));
  }
  const el = h('div', { class: 'title__wallpaper-css' });
  el.style.background = wallpaper.recipe.background;
  return el;
}

/** The title desktop: wallpaper, gadget sidebar, and glass windows as menus. */
export function createTitle(props: TitleProps): TitleView {
  const now = props.now ?? (() => new Date());
  const sound = (s: 'click' | 'open') => () => props.onUiSound(s);
  const wallpaperHost = h('div', { class: 'title__wallpaper', attrs: { 'aria-hidden': 'true' } });
  const setWallpaper = (id: string): void => {
    wallpaperHost.replaceChildren(wallpaperLayer(wallpaperFor(id)));
  };
  setWallpaper(props.prefs.get().wallpaper);

  // Main menu window.
  const save = props.save;
  const hasProgress = save.playtimeSeconds > 0 || save.chapter > 0 || save.lastCheckpointId !== null;
  const continueBtn = button(S.continue, 'pill lime menu-item title__menu-main', () => {
    sound('click')();
    props.onContinue();
  });
  continueBtn.disabled = !hasProgress;
  const newBtn = button(S.newGame, `pill menu-item ${hasProgress ? '' : 'lime title__menu-main'}`.trim(), () => {
    sound('click')();
    props.onNewGame();
  });
  const meta = h('p', { class: 'title__continue-meta', text: hasProgress ? fillTemplate(S.continueMeta, { chapter: save.chapter, area: AREA_NAMES[save.currentArea] }) : '' });
  const menu = h(
    'nav',
    { class: 'title__menu', attrs: { 'aria-label': S.menuTitle } },
    continueBtn,
    meta,
    newBtn,
    button(S.settings, 'pill menu-item', () => {
      sound('open')();
      props.onSettings();
    }),
    button(S.credits, 'pill menu-item', () => {
      sound('open')();
      props.onCredits();
    }),
    ...(props.districts ? [button(S.districts, 'pill menu-item title__districts', () => openDistricts())] : []),
    button(S.quit, 'pill menu-item title__quit', () => openQuit()),
  );
  enableArrowNav(menu, '.menu-item');
  const mainWin = createGlassWindow({ title: S.menuTitle, className: 'title__main-window' });
  mainWin.body.append(h('div', { class: 'title__wordmark' }, h('span', { class: 'title__logo', text: S.menuTitle }), h('span', { class: 'title__tagline', text: S.tagline })), menu);

  // Gadgets.
  const hourHand = h('span', { class: 'clock__hand is-hour' });
  const minuteHand = h('span', { class: 'clock__hand is-minute' });
  const clockLabel = h('span', { class: 'gadget__big' });
  const updateClock = (): void => {
    const t = wrongTime(now());
    hourHand.style.transform = `rotate(${(t.hours24 % 12) * 30 + t.minutes * 0.5}deg)`;
    minuteHand.style.transform = `rotate(${t.minutes * 6}deg)`;
    clockLabel.textContent = t.label;
  };
  updateClock();
  const clockTimer = setInterval(updateClock, CLOCK_TICK_MS);
  const clock = gadget(
    S.clockTitle,
    'gadget--clock',
    h('div', { class: 'clock__face', attrs: { 'aria-hidden': 'true' } }, ...Array.from({ length: 12 }, (_, i) => h('span', { class: 'clock__tick', attrs: { style: `transform: rotate(${i * 30}deg)` } })), hourHand, minuteHand, h('span', { class: 'clock__pin' })),
    clockLabel,
    h('span', { class: 'gadget__caption', text: S.clockCaption }),
  );

  const weather = gadget(
    S.weatherTitle,
    'gadget--weather',
    h('div', { class: 'weather__now' }, staticSvg(WEATHER_SVG, 'weather__icon'), h('div', {}, h('span', { class: 'gadget__big', text: S.weatherNow }), h('span', { class: 'gadget__caption', text: S.weatherCity }))),
    h('div', { class: 'weather__days' }, ...S.weatherForecast.map((f, i) => h('span', { class: 'weather__day' }, h('strong', { text: S.weatherDays[i] ?? '' }), h('span', { text: f })))),
  );

  const usage = gadget(
    S.meterTitle,
    'gadget--meter',
    h('div', { class: 'meter-gadget__dial', attrs: { 'aria-hidden': 'true' } }, h('span', { class: 'meter-gadget__needle' })),
    h('span', { class: 'gadget__big', text: S.meterValue }),
    h('span', { class: 'gadget__caption', text: S.meterCaption }),
  );

  const fish = gadget(
    S.fishTitle,
    'gadget--fish',
    h('div', { class: 'fish__tank', attrs: { 'aria-hidden': 'true' } }, staticSvg(FISH_SVG, 'fish__fish is-a'), staticSvg(FISH_SVG, 'fish__fish is-b')),
    h('span', { class: 'gadget__caption', text: fillTemplate(S.fishCaption, { count: save.fish.length }) }),
  );

  const thumbs = h('div', { class: 'wallpaper__thumbs', attrs: { role: 'radiogroup', 'aria-label': S.wallpaperTitle } });
  const renderThumbs = (): void => {
    const selected = props.prefs.get().wallpaper;
    thumbs.replaceChildren(
      ...availableWallpapers(save.wallpapers).map((w) => {
        const b = button('', 'wallpaper__thumb', () => {
          props.prefs.update({ wallpaper: w.id });
          props.onUiSound('click');
        });
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(w.id === selected));
        b.setAttribute('aria-label', w.label);
        b.title = w.label;
        b.tabIndex = w.id === selected ? 0 : -1;
        b.append(wallpaperLayer(w));
        return b;
      }),
    );
  };
  renderThumbs();
  enableArrowNav(thumbs, '.wallpaper__thumb', 'horizontal');
  const unsubPrefs = props.prefs.subscribe((prefs) => {
    setWallpaper(prefs.wallpaper);
    const hadFocus = thumbs.contains(document.activeElement);
    renderThumbs();
    if (hadFocus) thumbs.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  });
  const wallpapers = gadget(S.wallpaperTitle, 'gadget--wallpaper', thumbs, h('span', { class: 'gadget__caption', text: S.wallpaperHint }));

  const sidebar = h('aside', { class: 'title__sidebar', attrs: { 'aria-label': S.gadgetsLabel } }, clock, weather, usage, fish, wallpapers);

  const root = h('div', { class: 'title', attrs: { 'data-screen': 'title' } }, wallpaperHost, h('div', { class: 'title__desk' }, mainWin.root), sidebar);

  let quitLayer: HTMLElement | null = null;
  function openQuit(): void {
    props.onUiSound('open');
    const closeQuit = (): void => {
      quitLayer?.remove();
      quitLayer = null;
      props.onUiSound('click');
      focusFirst(menu);
    };
    const win = createGlassWindow({ title: S.quitTitle, className: 'title__quit-window', onClose: closeQuit, modal: true });
    const ok = button(S.quitOk, 'pill', closeQuit);
    ok.dataset['autofocus'] = '';
    win.body.append(h('p', { class: 'title__quit-body', text: S.quitBody }), h('div', { class: 'title__quit-actions' }, ok, button(S.quitAlsoOk, 'pill lime', closeQuit)));
    quitLayer = h('div', { class: 'title__modal' }, win.root);
    root.append(quitLayer);
    focusFirst(win.root);
  }

  function openDistricts(): void {
    const districts = props.districts;
    if (!districts) return;
    props.onUiSound('open');
    const close = (): void => {
      quitLayer?.remove();
      quitLayer = null;
      props.onUiSound('click');
      focusFirst(menu);
    };
    const win = createGlassWindow({ title: S.districtsTitle, className: 'title__districts-window', onClose: close, modal: true });
    const list = h(
      'div',
      { class: 'title__district-list', attrs: { role: 'group', 'aria-label': S.districtsTitle } },
      ...districts.areas.map((area) => {
        const b = button(AREA_NAMES[area], 'pill menu-item title__district', () => {
          quitLayer?.remove();
          quitLayer = null;
          props.onUiSound('click');
          districts.onPick(area);
        });
        b.dataset['area'] = area;
        return b;
      }),
    );
    enableArrowNav(list, '.title__district');
    win.body.append(h('p', { class: 'title__quit-body', text: S.districtsBody }), list, h('div', { class: 'title__quit-actions' }, button(S.districtsClose, 'pill', close)));
    quitLayer = h('div', { class: 'title__modal' }, win.root);
    root.append(quitLayer);
    focusFirst(list);
  }

  queueMicrotask(() => focusFirst(menu));

  return {
    root,
    focusMenu: () => focusFirst(menu),
    destroy() {
      clearInterval(clockTimer);
      unsubPrefs();
    },
  };
}

function gadget(title: string, className: string, ...children: HTMLElement[]): HTMLElement {
  return h('section', { class: `gadget glass ${className}`, attrs: { 'aria-label': title } }, h('h3', { class: 'gadget__title', text: title }), ...children);
}
