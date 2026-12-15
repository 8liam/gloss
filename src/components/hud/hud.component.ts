import type { SimSnapshot } from '../../lib/contracts';
import { h } from '../shared/dom';
import { formatParDelta, formatTimer } from '../shared/ui-format';
import { AREA_NAMES, CHECKPOINT_BADGE_MS, CHECKPOINT_FLASH_MS, HUD_LABELS as L } from './hud.config';
import { glossLevel, speedReadout } from './hud.logic';
import type { HudView } from './hud.types';
import './hud.css';

/** In-game HUD: gloss meter, speed, timer, strikes, restoration, carried orb, checkpoint feedback. */
export function createHud(): HudView {
  // Area and restoration, top left.
  const areaName = h('span', { class: 'hud-area__name' });
  const restoredFill = h('span', { class: 'hud-area__fill' });
  const restoredText = h('span', { class: 'hud-area__pct' });
  const area = h('div', { class: 'hud-area glass' }, areaName, h('span', { class: 'hud-area__bar', attrs: { 'aria-hidden': 'true' } }, restoredFill), restoredText);

  // Timer, top centre.
  const timerKind = h('span', { class: 'hud-timer__kind' });
  const timerValue = h('span', { class: 'hud-timer__value' });
  const timerPar = h('span', { class: 'hud-timer__par' });
  const timerDelta = h('span', { class: 'hud-timer__delta' });
  const timer = h('div', { class: 'hud-timer glass', attrs: { 'data-testid': 'hud-timer' } }, timerKind, timerValue, h('span', { class: 'hud-timer__meta' }, timerPar, timerDelta));

  // Speed and gloss meter, bottom right.
  const speedValue = h('span', { class: 'hud-speed__value', attrs: { 'data-testid': 'hud-speed' } });
  const speed = h('div', { class: 'hud-speed' }, speedValue, h('span', { class: 'hud-speed__unit', text: L.speed }));
  const meterFill = h('span', { class: 'hud-meter__fill' }, h('span', { class: 'hud-meter__bubbles' }));
  const meterPct = h('span', { class: 'hud-meter__pct' });
  const meterTube = h('span', { class: 'hud-meter__tube' }, meterFill);
  const meter = h(
    'div',
    { class: 'hud-meter', attrs: { role: 'meter', 'aria-label': L.gloss, 'aria-valuemin': '0', 'aria-valuemax': '100', 'data-testid': 'gloss-meter' } },
    h('span', { class: 'hud-meter__cap orb blue', attrs: { 'aria-hidden': 'true' } }, h('span', { class: 'hud-meter__cap-label', text: 'G' })),
    meterTube,
    meterPct,
  );
  const orbIcon = h('div', { class: 'hud-orb', attrs: { title: L.carrying } }, h('span', { class: 'orb' }), h('span', { class: 'visually-hidden', text: L.carrying }));
  const cluster = h('div', { class: 'hud-cluster' }, orbIcon, speed, meter);

  // Full-screen effects.
  const strikeEdges = h('div', { class: 'hud-strike', attrs: { 'aria-hidden': 'true', 'data-testid': 'hud-strike' } });
  const strikeLabel = h('div', { class: 'hud-strike-label' });
  const flash = h('div', { class: 'hud-flash', attrs: { 'aria-hidden': 'true' } });
  const badge = h('div', { class: 'hud-checkpoint glass', text: L.checkpoint, attrs: { role: 'status' } });
  badge.hidden = true;
  const prompt = h('div', { class: 'hud-prompt glass', attrs: { role: 'status', 'data-testid': 'hud-prompt' } });
  prompt.hidden = true;
  const objectiveText = h('span', { class: 'hud-objective__text' });
  const objective = h('div', { class: 'hud-objective glass', attrs: { 'data-testid': 'hud-objective' } }, h('span', { class: 'hud-objective__label', text: L.objective }), objectiveText);
  objective.hidden = true;

  const root = h('div', { class: 'hud', attrs: { 'data-screen': 'hud' } }, strikeEdges, flash, area, timer, cluster, strikeLabel, badge, prompt, objective);
  let badgeTimer: ReturnType<typeof setTimeout> | undefined;
  let flashTimer: ReturnType<typeof setTimeout> | undefined;

  return {
    root,
    update(s: SimSnapshot) {
      areaName.textContent = AREA_NAMES[s.area];
      const restored = Math.round(s.restoredPercent);
      restoredFill.style.width = `${restored}%`;
      restoredText.textContent = `${restored}% ${L.restored}`;

      timer.hidden = s.timer === null;
      if (s.timer) {
        timerKind.textContent = s.timer.kind === 'route' ? L.route : L.delivery;
        timerValue.textContent = formatTimer(s.timer.seconds);
        timerPar.textContent = `${L.par} ${formatTimer(s.timer.parSeconds)}`;
        timerDelta.textContent = formatParDelta(s.timer.seconds, s.timer.parSeconds);
        timer.classList.toggle('is-behind', s.timer.seconds > s.timer.parSeconds);
      }

      speedValue.textContent = speedReadout(s.player.speed);

      const pct = Math.round(s.glossMeter * 100);
      meterFill.style.width = `${pct}%`;
      const level = glossLevel(s.glossMeter);
      meter.dataset['level'] = level;
      meterPct.textContent = level === 'low' || level === 'flat' ? `${pct}% ${L.low}` : `${pct}%`;
      meter.setAttribute('aria-valuenow', String(pct));

      orbIcon.hidden = s.carryingOrb === null;
      root.dataset['strikes'] = String(s.strikes);
      strikeLabel.textContent = s.strikes > 0 ? `${L.strike} ${s.strikes}/2` : '';
    },
    checkpoint(photosensitive) {
      if (badgeTimer) clearTimeout(badgeTimer);
      badge.hidden = false;
      badgeTimer = setTimeout(() => (badge.hidden = true), CHECKPOINT_BADGE_MS);
      if (photosensitive) return;
      flash.classList.remove('is-on');
      void flash.offsetWidth;
      flash.classList.add('is-on');
      if (flashTimer) clearTimeout(flashTimer);
      flashTimer = setTimeout(() => flash.classList.remove('is-on'), CHECKPOINT_FLASH_MS);
    },
    setPrompt(text) {
      prompt.hidden = text === null;
      if (text !== null && prompt.textContent !== text) prompt.textContent = text;
    },
    setObjective(text) {
      objective.hidden = text === null;
      if (text !== null && objectiveText.textContent !== text) objectiveText.textContent = text;
    },
    destroy() {
      if (badgeTimer) clearTimeout(badgeTimer);
      if (flashTimer) clearTimeout(flashTimer);
    },
  };
}
