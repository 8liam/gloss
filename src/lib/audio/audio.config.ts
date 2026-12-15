import { HUB_AREA_ID, type AreaId } from '../contracts';

export const AUDIO_DEFAULTS = {
  area: HUB_AREA_ID satisfies AreaId,
  latencyHint: 'interactive',
} as const satisfies { area: AreaId; latencyHint: AudioContextLatencyCategory };

/** Small lead so events scheduled "now" are never in the past. */
export const SCHEDULE_LEAD = 0.01;

/** Changes smaller than this do not re-send mix automation. */
export const MIX_EPSILON = { speed: 4, gloss: 0.005, flatness: 0.005 } as const;

/** Seconds a spatial one-shot's panner stays connected after its last sound ends. */
export const SPATIAL_ONE_SHOT_TAIL = 0.25;

/** User gestures that may resume a suspended or interrupted context (iOS drops it on calls and lock). */
export const RESUME_GESTURE_EVENTS = ['pointerdown', 'keydown', 'touchend'] as const;

/** Area restoration milestones (percent) that ring the restore bloom. */
export const RESTORE_MILESTONE_STEP = 25;
