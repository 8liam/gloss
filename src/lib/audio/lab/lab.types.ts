import type { AreaId } from '../../contracts';
import type { SfxId } from '../sfx/sfx.config';

/** Test hook the audio lab exposes on window for Playwright. */
export interface AudioLabHook {
  renderChimeRms(): Promise<number>;
  /** Peak, not RMS: short sounds in a long buffer have a tiny RMS. */
  renderSfxPeak(id: SfxId): Promise<number>;
  renderScoreRms(area: AreaId, flatness: number): Promise<number>;
  readonly sfxIds: readonly SfxId[];
  readonly areaIds: readonly AreaId[];
}

declare global {
  interface Window {
    __glossAudioLab?: AudioLabHook;
  }
}
