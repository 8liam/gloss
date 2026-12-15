// Theme first so component stylesheets can override kit classes like .glass.
import '../shared/theme.css';
import { createUiPrefsStore } from '../../lib/persistence';
import type { AreaId, GameSettings } from '../../lib/contracts';
import { createBoot } from '../boot/boot.component';
import { createCredits } from '../credits/credits.component';
import { createDialogue } from '../dialogue/dialogue.component';
import { createHud } from '../hud/hud.component';
import { AREA_NAMES } from '../hud/hud.config';
import { createPause } from '../pause/pause.component';
import { createPhotoMode } from '../photo-mode/photo-mode.component';
import { createPip } from '../pip/pip.component';
import { pipLine } from '../pip/pip.logic';
import type { PipTopic } from '../pip/pip.types';
import { createSettings } from '../settings/settings.component';
import { h } from '../shared/dom';
import { escalatingLine, formatTimer } from '../shared/ui-format';
import { fillTemplate } from '../title/title.logic';
import { createTitle } from '../title/title.component';
import { createToasts } from '../toasts/toasts.component';
import { FLAT_TOASTS, TOAST_TITLES } from '../toasts/toasts.config';
import { EVENT_TOASTS, LIVE_SCREENS, OVERLAY_SCREENS, REUSED_BASE_SCREENS, UI_ROOT_CLASS } from './ui-root.config';
import { a11yClasses } from './ui-root.logic';
import type { UiDeps, UiHandle, UiScreen } from './ui-root.types';

interface Mounted {
  root: HTMLElement;
  destroy?: () => void;
  focus?: () => void;
}

const isOverlay = (screen: UiScreen): boolean => (OVERLAY_SCREENS as readonly string[]).includes(screen);
const isReusedBase = (screen: UiScreen): boolean => (REUSED_BASE_SCREENS as readonly string[]).includes(screen);
const isLive = (screen: UiScreen): boolean => (LIVE_SCREENS as readonly string[]).includes(screen);

/** Mount the whole UI shell into `container`. Returns a handle to drive it. */
export function mountUi(container: HTMLElement, deps: UiDeps): UiHandle {
  const { bus, hooks, settingsStore, saveStore } = deps;
  const prefsStore = deps.prefsStore ?? createUiPrefsStore();

  const baseLayer = h('div', { class: 'layer layer--base' });
  const hudLayer = h('div', { class: 'layer passive layer--hud' });
  const overlayLayer = h('div', { class: 'layer layer--overlay' });
  const chatterLayer = h('div', { class: 'layer passive layer--chatter' });
  const root = h('div', { class: UI_ROOT_CLASS, attrs: { 'data-testid': 'gloss-ui' } }, baseLayer, hudLayer, overlayLayer, chatterLayer);
  container.append(root);

  // Always-mounted pieces.
  const hud = createHud();
  hudLayer.append(hud.root);
  const pip = createPip({ onSpeak: (text) => hooks.onBlip('pip', text) });
  const dialogue = createDialogue({
    onBlip: (id, text) => hooks.onBlip(id, text),
    onChoice: (choiceId, option) => {
      if (deps.dialogueActions) deps.dialogueActions.choose(choiceId, option);
      else bus.emit({ type: 'choice/made', choiceId, option });
    },
    onEnded: (dialogueId) => {
      // The runtime ends a dialogue itself when autoEndDialogue is set. Skip if it already did.
      if (deps.story?.playingDialogue()?.id !== dialogueId) return;
      if (deps.dialogueActions) deps.dialogueActions.close(dialogueId);
      else bus.emit({ type: 'dialogue/ended', dialogueId });
    },
  });
  const toasts = createToasts();
  chatterLayer.append(dialogue.root, pip.root, toasts.root);

  const topicCounts = new Map<PipTopic, number>();
  const pipTopic = (topic: PipTopic): void => {
    const count = topicCounts.get(topic) ?? 0;
    topicCounts.set(topic, count + 1);
    pip.say(pipLine(topic, count));
  };

  // Accessibility classes follow settings.
  const applySettings = (s: GameSettings): void => {
    for (const [cls, on] of Object.entries(a11yClasses(s))) root.classList.toggle(cls, on);
  };
  applySettings(settingsStore.get());
  const unsubSettings = settingsStore.subscribe(applySettings);

  // Screen state.
  let current: UiScreen = 'boot';
  let base: Mounted | null = null;
  let overlay: Mounted | null = null;
  let baseScreen: UiScreen = 'boot';
  let hudHidden = false;

  const mountBase = (screen: UiScreen, view: Mounted): void => {
    base?.destroy?.();
    baseLayer.replaceChildren(view.root);
    base = view;
    baseScreen = screen;
  };
  const clearOverlay = (): void => {
    overlay?.destroy?.();
    overlayLayer.replaceChildren();
    overlay = null;
  };
  const mountOverlay = (view: Mounted): void => {
    clearOverlay();
    overlayLayer.append(view.root);
    overlay = view;
  };

  const sound = hooks.onUiSound;

  const buildBase = (screen: UiScreen): Mounted | null => {
    switch (screen) {
      case 'boot':
        return createBoot({
          skippable: saveStore.get().bootSeen,
          strings: deps.boot?.strings,
          timing: deps.boot?.timing,
          onChime: hooks.onChime,
          onUiSound: sound,
          onDone: () => {
            saveStore.update((s) => ({ ...s, bootSeen: true }));
            show('title');
          },
        });
      case 'title': {
        const view = createTitle({
          save: saveStore.get(),
          prefs: prefsStore,
          now: deps.now,
          onUiSound: sound,
          onContinue: () => startGame('continue'),
          onNewGame: () => startGame('new'),
          onSettings: () => show('settings'),
          onCredits: () => show('credits'),
          ...(deps.districts && hooks.onStartDistrict ? { districts: { areas: deps.districts, onPick: startDistrict } } : {}),
        });
        return { root: view.root, destroy: view.destroy, focus: view.focusMenu };
      }
      case 'credits':
      case 'credits-flat':
        return createCredits({
          variant: screen === 'credits-flat' ? 'flat' : 'gloss',
          sections: screen === 'credits-flat' ? deps.credits?.flat : deps.credits?.gloss,
          onUiSound: sound,
          onClose: () => show('title'),
        });
      case 'hud':
        return { root: h('div', { class: 'hud-backdrop' }) };
      default:
        return null;
    }
  };

  const buildOverlay = (screen: UiScreen): Mounted | null => {
    switch (screen) {
      case 'settings': {
        const returnTo = baseScreen === 'hud' ? 'pause' : 'title';
        return createSettings({ store: settingsStore, onUiSound: sound, onClose: () => show(returnTo) });
      }
      case 'pause': {
        const view = createPause({
          onUiSound: sound,
          onResume: () => bus.emit({ type: 'game/paused', paused: false }),
          onSettings: () => show('settings'),
          onQuitToTitle: () => {
            hooks.onQuitToTitle();
            show('title');
          },
          onMinimize: () => pipTopic('minimize'),
        });
        queueMicrotask(view.focus);
        return view;
      }
      case 'photo':
        return createPhotoMode({
          onUiSound: sound,
          photosensitive: () => settingsStore.get().accessibility.photosensitive,
          onChange: (state) => {
            setHudHidden(state.hideHud);
            hooks.onPhotoChange?.(state);
          },
          onCapture: hooks.onPhotoCapture,
          onExit: () => show('hud'),
        });
      default:
        return null;
    }
  };

  const setHudHidden = (hidden: boolean): void => {
    hudHidden = hidden;
    syncVisibility();
  };

  const syncVisibility = (): void => {
    const live = isLive(current);
    hudLayer.hidden = !live || (current === 'photo' && hudHidden);
    chatterLayer.hidden = !live || (current === 'photo' && hudHidden);
    if (!live) {
      dialogue.clear();
      pip.hide();
    }
    root.dataset['currentScreen'] = current;
  };

  function show(screen: UiScreen): void {
    let rebuilt = false;
    const wantsHudBase = screen === 'pause' || screen === 'photo';
    if (isOverlay(screen)) {
      if (wantsHudBase && baseScreen !== 'hud') {
        const view = buildBase('hud');
        if (view) mountBase('hud', view);
      }
      if (screen === 'settings' && baseScreen !== 'title' && baseScreen !== 'hud') {
        const view = buildBase('title');
        if (view) mountBase('title', view);
      }
      const view = buildOverlay(screen);
      if (view) mountOverlay(view);
      if (screen === 'photo') hudHidden = true;
    } else if (isReusedBase(screen) && screen === baseScreen && base) {
      // Closing an overlay over the same base: keep it, and let the overlay hand focus back to its opener.
      clearOverlay();
    } else {
      clearOverlay();
      const view = buildBase(screen);
      if (view) mountBase(screen, view);
      rebuilt = true;
    }
    current = screen;
    syncVisibility();
    if (rebuilt) base?.focus?.();
  }

  const startGame = (mode: 'continue' | 'new'): void => {
    hooks.onStartGame(mode);
    show('hud');
  };

  function startDistrict(area: AreaId): void {
    hooks.onStartDistrict?.(area);
    show('hud');
  }

  // HUD frame loop.
  let raf = 0;
  const frame = (): void => {
    if (isLive(current)) {
      const snapshot = deps.getSnapshot();
      if (snapshot) hud.update(snapshot);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  // Bus wiring.
  let flatToastCount = 0;
  const flatToast = (): void => {
    toasts.show(escalatingLine<string>(FLAT_TOASTS, flatToastCount % FLAT_TOASTS.length, ''), { variant: 'flat', title: TOAST_TITLES.clarity });
    flatToastCount += 1;
  };
  const offs = [
    bus.on('game/paused', (e) => {
      if (e.paused && (current === 'hud' || current === 'photo')) show('pause');
      else if (!e.paused && (current === 'pause' || current === 'settings')) show('hud');
    }),
    bus.on('dialogue/line', (e) => {
      const playing = deps.story?.playingDialogue() ?? null;
      if (playing?.choice) dialogue.setChoice(playing.id, playing.choice);
      dialogue.push(e.speaker, e.text, playing?.id);
    }),
    bus.on('checkpoint/reached', () => {
      hud.checkpoint(settingsStore.get().accessibility.photosensitive);
      pipTopic('checkpoint');
    }),
    bus.on('player/respawned', () => pipTopic('respawn')),
    bus.on('flattener/touched', () => {
      pipTopic('strike');
      flatToast();
    }),
    bus.on('flattener/hunting', flatToast),
    bus.on('orb/picked-up', () => {
      toasts.show(EVENT_TOASTS.orb, { title: TOAST_TITLES.orb });
      pipTopic('orb');
    }),
    bus.on('orb/delivered', (e) => toasts.show(fillTemplate(EVENT_TOASTS.delivery, { time: formatTimer(e.seconds) }), { title: TOAST_TITLES.delivery })),
    bus.on('area/restored', (e) => {
      toasts.show(fillTemplate(EVENT_TOASTS.restored, { area: AREA_NAMES[e.area], percent: Math.round(e.percent) }), { title: TOAST_TITLES.restored });
      pipTopic('restored');
    }),
    bus.on('collectible/found', (e) => toasts.show(fillTemplate(EVENT_TOASTS.collectible[e.kind], { id: e.itemId }), { title: TOAST_TITLES.collectible })),
    bus.on('route/finished', (e) =>
      toasts.show(fillTemplate(e.beatGhost ? EVENT_TOASTS.routeBeatGhost : EVENT_TOASTS.route, { time: formatTimer(e.seconds) }), { title: TOAST_TITLES.route }),
    ),
    bus.on('ending/reached', (e) => {
      if (deps.autoCredits !== false) show(e.ending === 'update' ? 'credits-flat' : 'credits');
    }),
  ];

  const onKey = (event: KeyboardEvent): void => {
    if (!deps.handlePauseKey || event.repeat) return;
    if (current !== 'hud') return;
    if (event.code === settingsStore.get().input.keybinds.pause) {
      event.preventDefault();
      bus.emit({ type: 'game/paused', paused: true });
    }
  };
  window.addEventListener('keydown', onKey);

  show(deps.initialScreen ?? 'boot');

  return {
    show,
    screen: () => current,
    setPrompt: (text) => hud.setPrompt(text),
    setObjective: (text) => hud.setObjective(text),
    advanceDialogue: () => dialogue.advance(),
    toast: (text, options) => toasts.show(text, options),
    pipSay: (text) => pip.say(text),
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      offs.forEach((off) => off());
      unsubSettings();
      clearOverlay();
      base?.destroy?.();
      hud.destroy();
      pip.destroy();
      dialogue.destroy();
      toasts.destroy();
      root.remove();
    },
  };
}
