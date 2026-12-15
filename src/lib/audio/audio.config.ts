import { HUB_AREA_ID, type AreaId } from '../contracts';

export const AUDIO_DEFAULTS = {
  area: HUB_AREA_ID satisfies AreaId,
  latencyHint: 'interactive',
} as const satisfies { area: AreaId; latencyHint: AudioContextLatencyCategory };

/** Small lead so events scheduled "now" are never in the past. */
export const SCHEDULE_LEAD = 0.01;

/** Changes smaller than this do not re-send mix automation. */
export const MIX_EPSILON = { speed: 4, gloss: 0.005, flatness: 0.005 } as const;

/** Seconds to keep a spatial one-shot's panner alive before disconnecting it. */
export const SPATIAL_ONE_SHOT_LIFETIME = 6;

/** Area restoration milestones (percent) that ring the restore bloom. */
export const RESTORE_MILESTONE_STEP = 25;
