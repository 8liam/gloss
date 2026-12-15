import type { GlossFieldView, SimSnapshot } from '../../lib/contracts';
import { LAB_SIM } from './ui-lab.config';

const FIELD_RES = 4;

const glossField: GlossFieldView = {
  resolution: FIELD_RES,
  boundsMin: [0, 0],
  boundsMax: [1, 1],
  cells: new Float32Array(FIELD_RES * FIELD_RES),
  dirty: null,
  clearDirty: () => undefined,
};

export interface FakeSimState {
  strikes: 0 | 1 | 2;
  carryingOrb: string | null;
  timerRunning: boolean;
  restoredPercent: number;
}

/** A moving fake snapshot so the HUD can be seen without the engine. */
export function createFakeSim(): { state: FakeSimState; snapshot: () => SimSnapshot } {
  const state: FakeSimState = { strikes: 0, carryingOrb: null, timerRunning: true, restoredPercent: LAB_SIM.restoredPercent };
  const start = performance.now();
  let tick = 0;
  return {
    state,
    snapshot() {
      tick += 1;
      const t = performance.now() - start;
      const speed = LAB_SIM.baseSpeed + Math.sin((t / LAB_SIM.speedPeriodMs) * Math.PI * 2) * LAB_SIM.speedSwing;
      const meter = 0.5 + 0.5 * Math.sin((t / LAB_SIM.meterPeriodMs) * Math.PI * 2);
      return {
        tick,
        area: 'lagoon-key',
        paused: false,
        player: {
          prevPosition: [0, 0, 0],
          position: [0, 0, 0],
          prevEyeHeight: 64,
          eyeHeight: 64,
          velocity: [speed, 0, 0],
          speed,
          yaw: 0,
          pitch: 0,
          onGround: true,
          surfing: false,
          ducked: false,
          onLadder: false,
          landPunch: 0,
        },
        glossMeter: meter,
        strikes: state.strikes,
        flatteners: [],
        ghosts: [],
        glossField,
        restoredPercent: state.restoredPercent,
        carryingOrb: state.carryingOrb,
        timer: state.timerRunning ? { id: 'lagoon-loop', kind: 'route', seconds: (t / 1000) % (LAB_SIM.parSeconds * 1.4), parSeconds: LAB_SIM.parSeconds } : null,
        collected: new Set<string>(),
      };
    },
  };
}
