import type { GameSettings } from '../../lib/contracts';
import { A11Y_CLASSES } from '../shared/shared.config';

/** Root classes implied by accessibility settings. Pure. */
export function a11yClasses(settings: GameSettings): Record<string, boolean> {
  const a = settings.accessibility;
  return {
    [A11Y_CLASSES.reduceMotion]: !a.motionEffects,
    [A11Y_CLASSES.photosensitive]: a.photosensitive,
    [A11Y_CLASSES.colourblind]: a.colourblind !== 'off',
    [A11Y_CLASSES.reduceBloom]: a.reduceBloom,
    [A11Y_CLASSES.noSubtitles]: !a.subtitles,
  };
}
