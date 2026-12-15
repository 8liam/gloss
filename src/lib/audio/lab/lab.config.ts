import type { CharacterId } from '../../contracts';

export const LAB_TEXT = {
  unlock: 'Start audio',
  unlocked: 'Audio running',
  chime: 'Play startup chime',
  music: 'Music',
  flattener: 'Orbiting Flattener (HRTF)',
  hunting: 'Hunting',
  sections: {
    boot: 'Boot',
    score: 'Score',
    mix: 'Mix',
    sfx: 'SFX',
    ui: 'UI',
    blips: 'Dialogue blips',
    spatial: 'Spatial',
    check: 'Offline check',
  },
  sliders: {
    speed: 'Speed (u/s)',
    gloss: 'Gloss meter',
    flatness: 'Flatness',
  },
  rmsButton: 'Render chime offline, show RMS',
} as const;

export const LAB_SLIDERS = {
  speed: { min: 0, max: 1200, step: 10, value: 300 },
  gloss: { min: 0, max: 1, step: 0.01, value: 0.6 },
  flatness: { min: 0, max: 1, step: 0.01, value: 0 },
} as const;

export const LAB_LINES = {
  wren: 'Did you see that? The whole pier lit up when I ran past.',
  pip: 'Ooh! Speed means shine. Shine means colour. Go go go!',
  plain: 'Version two point oh. Cleaner. Simpler. Grey.',
  ada: 'The turbines still remember their old gradients, you know.',
  dash: 'Race you to the maglev, last one there is a flat icon!',
  mika: 'The butterflies only come back when the glass is glossy again?',
  citizen: 'Nice day for it. Bit beige lately, though.',
} as const satisfies Record<CharacterId, string>;

/** Orbiting Flattener demo, Source units. */
export const LAB_ORBIT = { radius: 300, height: 64, secondsPerTurn: 8, id: 'lab-flattener' } as const;
export const LAB_EYE_HEIGHT = 64;
