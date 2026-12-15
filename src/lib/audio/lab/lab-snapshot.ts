import type { AreaId, GlossFieldView, SimSnapshot, Vec3Tuple } from '../../contracts';
import { LAB_EYE_HEIGHT, LAB_ORBIT } from './lab.config';

const FIELD: GlossFieldView = {
  resolution: 1,
  boundsMin: [-1, -1],
  boundsMax: [1, 1],
  cells: new Float32Array([1]),
  dirty: null,
  clearDirty: () => undefined,
};

export interface LabState {
  readonly area: AreaId;
  readonly speed: number;
  readonly gloss: number;
  readonly flattener: { readonly position: Vec3Tuple; readonly hunting: boolean } | null;
}

/** A minimal SimSnapshot for driving the audio system without the sim. */
export function labSnapshot(state: LabState, tick: number): SimSnapshot {
  const origin: Vec3Tuple = [0, 0, 0];
  return {
    tick,
    area: state.area,
    paused: false,
    player: {
      prevPosition: origin,
      position: origin,
      prevEyeHeight: LAB_EYE_HEIGHT,
      eyeHeight: LAB_EYE_HEIGHT,
      velocity: [0, 0, -state.speed],
      speed: state.speed,
      yaw: 0,
      pitch: 0,
      onGround: true,
      surfing: false,
      ducked: false,
      onLadder: false,
      landPunch: 0,
    },
    glossMeter: state.gloss,
    strikes: 0,
    flatteners: state.flattener
      ? [{ id: LAB_ORBIT.id, prevPosition: state.flattener.position, position: state.flattener.position, hunting: state.flattener.hunting }]
      : [],
    ghosts: [],
    glossField: FIELD,
    restoredPercent: 100,
    carryingOrb: null,
    timer: null,
    collected: new Set(),
  };
}
