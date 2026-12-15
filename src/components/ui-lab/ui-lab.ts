import { EventBus, type Dialogue } from '../../lib/contracts';
import { createSaveStore, createSettingsStore, createUiPrefsStore } from '../../lib/persistence';
import { button, h } from '../shared/dom';
import { mountUi } from '../ui-root/ui-root.component';
import { UI_SCREENS } from '../ui-root/ui-root.config';
import type { UiScreen, UiStory } from '../ui-root/ui-root.types';
import { createFakeSim } from './fake-sim';
import { LAB_CHOICE_DIALOGUE, LAB_DIALOGUE, LAB_FAST_BOOT, LAB_LOG_MAX, LAB_PARAMS, LAB_STRINGS as S } from './ui-lab.config';
import type { LabEventButton } from './ui-lab.types';
import './ui-lab.css';

/** Dev page: mounts the UI with a fake bus and sim so every screen can be seen. */
function startLab(): void {
  const host = document.getElementById('ui-root');
  if (!host) throw new Error('ui-lab: #ui-root missing');
  const params = new URLSearchParams(location.search);
  const requested = params.get(LAB_PARAMS.screen);
  const screen: UiScreen = UI_SCREENS.find((s) => s === requested) ?? 'boot';
  const fast = params.has(LAB_PARAMS.fast);

  const log = h('ol', { class: 'lab__log', attrs: { 'aria-label': S.log, 'data-testid': 'lab-log' } });
  const note = (text: string): void => {
    log.prepend(h('li', { text: `${new Date().toLocaleTimeString()}  ${text}` }));
    while (log.children.length > LAB_LOG_MAX) log.lastElementChild?.remove();
  };

  const bus = new EventBus((error) => note(`listener error: ${String(error)}`));
  const sim = createFakeSim();
  const settingsStore = createSettingsStore({ bus });
  const saveStore = createSaveStore();
  const prefsStore = createUiPrefsStore();

  // Fake story slice: tracks the playing dialogue and ends it after a choice, as the runtime does.
  let playing: Dialogue | null = null;
  const story: UiStory = {
    getDialogue: (id) => (id === LAB_CHOICE_DIALOGUE.id ? LAB_CHOICE_DIALOGUE : null),
    playingDialogue: () => playing,
  };
  bus.on('dialogue/ended', (e) => {
    note(`bus: dialogue/ended ${e.dialogueId}`);
    if (playing?.id === e.dialogueId) playing = null;
  });
  bus.on('choice/made', (e) => {
    note(`bus: choice/made ${e.choiceId}=${e.option}`);
    if (playing?.choice?.choiceId === e.choiceId) bus.emit({ type: 'dialogue/ended', dialogueId: playing.id });
  });

  const ui = mountUi(host, {
    bus,
    story,
    getSnapshot: sim.snapshot,
    settingsStore,
    saveStore,
    prefsStore,
    initialScreen: screen,
    handlePauseKey: true,
    boot: fast ? { timing: LAB_FAST_BOOT } : undefined,
    hooks: {
      onChime: () => note('onChime()'),
      onBlip: (id, text) => note(`onBlip(${id}, "${text.slice(0, 40)}")`),
      onUiSound: (sound) => note(`onUiSound(${sound})`),
      onStartGame: (mode) => note(`onStartGame(${mode})`),
      onQuitToTitle: () => note('onQuitToTitle()'),
      onPhotoCapture: (state) => note(`onPhotoCapture(flare ${state.lensFlare}, ev ${state.exposure})`),
      onPhotoChange: (state) => note(`onPhotoChange(flare ${state.lensFlare})`),
    },
  });
  bus.on('settings/changed', () => note('bus: settings/changed'));

  let line = 0;
  const events: LabEventButton[] = [
    {
      label: 'Dialogue line',
      run: () => {
        const next = LAB_DIALOGUE[line % LAB_DIALOGUE.length];
        line += 1;
        if (next) bus.emit({ type: 'dialogue/line', speaker: next.speaker, text: next.text });
      },
    },
    {
      label: 'Choice dialogue',
      run: () => {
        playing = LAB_CHOICE_DIALOGUE;
        for (const l of LAB_CHOICE_DIALOGUE.lines) bus.emit({ type: 'dialogue/line', speaker: l.speaker, text: l.text });
      },
    },
    { label: 'Flat toast', run: () => bus.emit({ type: 'flattener/hunting', flattenerId: 'lab-flattener' }) },
    { label: 'Checkpoint', run: () => bus.emit({ type: 'checkpoint/reached', checkpointId: 'lab-cp' }) },
    {
      label: 'Strike',
      run: () => {
        sim.state.strikes = sim.state.strikes === 2 ? 0 : sim.state.strikes === 1 ? 2 : 1;
        if (sim.state.strikes > 0) bus.emit({ type: 'flattener/touched', flattenerId: 'lab-flattener', strike: sim.state.strikes === 2 ? 2 : 1 });
      },
    },
    {
      label: 'Orb',
      run: () => {
        sim.state.carryingOrb = sim.state.carryingOrb ? null : 'lab-delivery';
        if (sim.state.carryingOrb) bus.emit({ type: 'orb/picked-up', deliveryId: 'lab-delivery' });
        else bus.emit({ type: 'orb/delivered', deliveryId: 'lab-delivery', seconds: 41.37 });
      },
    },
    {
      label: 'Restore +10%',
      run: () => {
        sim.state.restoredPercent = Math.min(100, sim.state.restoredPercent + 10);
        bus.emit({ type: 'area/restored', area: 'lagoon-key', percent: sim.state.restoredPercent });
      },
    },
    { label: 'Respawn', run: () => bus.emit({ type: 'player/respawned', checkpointId: 'lab-cp' }) },
    { label: 'Found wallpaper', run: () => saveStore.update((s) => ({ ...s, wallpapers: [...new Set([...s.wallpapers, 'lagoon-noon', 'media-dusk', 'cloud-floor'])] })) },
    { label: 'Pause', run: () => bus.emit({ type: 'game/paused', paused: true }) },
    { label: 'Reset save', run: () => saveStore.reset() },
  ];

  const screenButtons = UI_SCREENS.map((s) => {
    const b = button(s, 'lab__btn', () => ui.show(s));
    b.dataset['labScreen'] = s;
    return b;
  });
  const panel = h(
    'aside',
    { class: 'lab', attrs: { 'aria-label': S.title } },
    h('header', { class: 'lab__head' }, h('strong', { text: S.title }), button('–', 'lab__btn lab__collapse', () => panel.classList.toggle('is-collapsed'))),
    h('div', { class: 'lab__body' }, h('h2', { text: S.screens }), h('div', { class: 'lab__row' }, ...screenButtons), h('h2', { text: S.events }), h('div', { class: 'lab__row' }, ...events.map((e) => button(e.label, 'lab__btn', e.run))), h('h2', { text: S.log }), log),
  );
  if (params.has('nolab')) panel.hidden = true;
  document.body.append(panel);
}

startLab();
