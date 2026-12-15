import { AREA_IDS, CHARACTER_IDS, createDefaultSettings, type AreaId, type Vec3Tuple } from '../../contracts';
import { createAudioSystem } from '../audio-system';
import { AUDIO_BUSES } from '../buses/buses.config';
import { bufferPeak, bufferRms, renderChime, renderChimeThroughMaster, renderScore, renderSfx } from '../offline';
import { AREA_MUSIC } from '../score/areas.config';
import { SFX_IDS, UI_SOUND_IDS } from '../sfx/sfx.config';
import { pitchClassName } from '../theory/theory';
import { labSnapshot, type LabState } from './lab-snapshot';
import { LAB_LINES, LAB_ORBIT, LAB_SLIDERS, LAB_TEXT } from './lab.config';
import type { AudioLabHook } from './lab.types';

const settings = createDefaultSettings().audio;
const audio = createAudioSystem(settings);

let state: LabState = { area: 'lagoon-key', speed: LAB_SLIDERS.speed.value, gloss: LAB_SLIDERS.gloss.value, flattener: null };
let orbitOn = false;
let hunting = false;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function section(root: HTMLElement, title: string): HTMLElement {
  const box = el('section', undefined, 'panel');
  box.append(el('h2', title));
  const body = el('div', undefined, 'row');
  box.append(body);
  root.append(box);
  return body;
}

function button(parent: HTMLElement, label: string, onClick: () => void, testId?: string): HTMLButtonElement {
  const b = el('button', label);
  b.type = 'button';
  if (testId) b.dataset['testid'] = testId;
  b.addEventListener('click', () => {
    void ensureUnlocked().then(onClick);
  });
  parent.append(b);
  return b;
}

function slider(
  parent: HTMLElement,
  label: string,
  config: { min: number; max: number; step: number; value: number },
  onInput: (value: number) => void,
): void {
  const wrap = el('label', undefined, 'slider');
  const caption = el('span', `${label}: ${config.value}`);
  const input = el('input');
  input.type = 'range';
  input.min = String(config.min);
  input.max = String(config.max);
  input.step = String(config.step);
  input.value = String(config.value);
  input.addEventListener('input', () => {
    const value = Number(input.value);
    caption.textContent = `${label}: ${value}`;
    onInput(value);
  });
  wrap.append(caption, input);
  parent.append(wrap);
}

let status: HTMLElement | null = null;

async function ensureUnlocked(): Promise<void> {
  if (audio.unlocked) return;
  await audio.unlock();
  if (status) status.textContent = LAB_TEXT.unlocked;
}

function areaLabel(area: AreaId): string {
  const m = AREA_MUSIC[area];
  return `${area} (${pitchClassName(m.rootMidi)} ${m.mode}, ${m.bpm} bpm, ${m.lead})`;
}

function orbitPosition(seconds: number): Vec3Tuple {
  const angle = (seconds / LAB_ORBIT.secondsPerTurn) * Math.PI * 2;
  return [Math.cos(angle) * LAB_ORBIT.radius, LAB_ORBIT.height, Math.sin(angle) * LAB_ORBIT.radius];
}

function loop(): void {
  let last = performance.now();
  let tick = 0;
  const frame = (t: number): void => {
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    tick += 1;
    state = { ...state, flattener: orbitOn ? { position: orbitPosition(t / 1000), hunting } : null };
    audio.update(labSnapshot(state, tick), dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function build(root: HTMLElement): void {
  const boot = section(root, LAB_TEXT.sections.boot);
  status = el('span', '', 'status');
  button(boot, LAB_TEXT.unlock, () => undefined, 'unlock');
  button(boot, LAB_TEXT.chime, () => audio.playChime(), 'chime');
  boot.append(status);

  const score = section(root, LAB_TEXT.sections.score);
  for (const area of AREA_IDS) {
    button(score, areaLabel(area), () => {
      state = { ...state, area };
      audio.setArea(area);
      audio.setMusicEnabled(true);
    }, `area-${area}`);
  }
  const musicToggle = el('label', undefined, 'toggle');
  const musicBox = el('input');
  musicBox.type = 'checkbox';
  musicBox.checked = true;
  musicBox.addEventListener('change', () => {
    void ensureUnlocked().then(() => audio.setMusicEnabled(musicBox.checked));
  });
  musicToggle.append(musicBox, el('span', LAB_TEXT.music));
  score.append(musicToggle);

  const mix = section(root, LAB_TEXT.sections.mix);
  slider(mix, LAB_TEXT.sliders.speed, LAB_SLIDERS.speed, (v) => {
    state = { ...state, speed: v };
  });
  slider(mix, LAB_TEXT.sliders.gloss, LAB_SLIDERS.gloss, (v) => {
    state = { ...state, gloss: v };
  });
  slider(mix, LAB_TEXT.sliders.flatness, LAB_SLIDERS.flatness, (v) => audio.setFlatness(v));
  audio.setFlatness(LAB_SLIDERS.flatness.value);
  let volumes = settings;
  for (const bus of AUDIO_BUSES) {
    slider(mix, bus, { min: 0, max: 1, step: 0.01, value: settings[bus] }, (v) => {
      volumes = { ...volumes, [bus]: v };
      audio.setVolumes(volumes);
    });
  }

  const sfx = section(root, LAB_TEXT.sections.sfx);
  for (const id of SFX_IDS) {
    button(sfx, id, () => audio.playSfx(id, { intensity: Math.min(1, state.speed / LAB_SLIDERS.speed.max) }), `sfx-${id}`);
  }

  const ui = section(root, LAB_TEXT.sections.ui);
  for (const id of UI_SOUND_IDS) button(ui, id, () => audio.playUi(id), `ui-${id}`);

  const blips = section(root, LAB_TEXT.sections.blips);
  for (const id of CHARACTER_IDS) {
    button(blips, id, () => audio.blip(id, LAB_LINES[id]), `blip-${id}`);
  }

  const spatial = section(root, LAB_TEXT.sections.spatial);
  const orbit = el('label', undefined, 'toggle');
  const orbitBox = el('input');
  orbitBox.type = 'checkbox';
  orbitBox.addEventListener('change', () => {
    void ensureUnlocked().then(() => {
      orbitOn = orbitBox.checked;
    });
  });
  orbit.append(orbitBox, el('span', LAB_TEXT.flattener));
  const huntLabel = el('label', undefined, 'toggle');
  const huntBox = el('input');
  huntBox.type = 'checkbox';
  huntBox.addEventListener('change', () => {
    hunting = huntBox.checked;
  });
  huntLabel.append(huntBox, el('span', LAB_TEXT.hunting));
  spatial.append(orbit, huntLabel);

  const check = section(root, LAB_TEXT.sections.check);
  const rmsOut = el('output', '', 'status');
  rmsOut.dataset['testid'] = 'rms';
  const rmsButton = el('button', LAB_TEXT.rmsButton);
  rmsButton.type = 'button';
  rmsButton.addEventListener('click', () => {
    void hook.renderChimeRms().then((rms) => {
      rmsOut.textContent = `RMS ${rms.toFixed(4)}`;
    });
  });
  check.append(rmsButton, rmsOut);
}

const hook: AudioLabHook = {
  renderChimeRms: async () => bufferRms(await renderChime()),
  renderChimeMasterPeak: async (layers) => bufferPeak(await renderChimeThroughMaster(layers)),
  renderSfxPeak: async (id) => bufferPeak(await renderSfx(id)),
  renderScoreRms: async (area, flatness) =>
    bufferRms(await renderScore(area, { seconds: 3, speed: 900, gloss: 1, flatness })),
  sfxIds: SFX_IDS,
  areaIds: AREA_IDS,
};
window.__glossAudioLab = hook;

const root = document.getElementById('lab-root');
if (root) build(root);
loop();
