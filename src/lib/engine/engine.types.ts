import type { GameEvent, GameSettings, Level, RenderAlpha, SimSnapshot } from '../contracts';
import type { RendererBackend } from './renderer/renderer.config';

/** A camera pose in metres and degrees (library yaw/pitch convention). */
export interface CameraPose {
  readonly position: readonly [number, number, number];
  readonly yaw: number;
  readonly pitch: number;
}

export interface Engine {
  readonly backend: RendererBackend;
  loadLevel(level: Level): void;
  render(snapshot: SimSnapshot, alpha: RenderAlpha): void;
  resize(): void;
  setSettings(settings: GameSettings): void;
  onEvent(event: GameEvent): void;
  /** Debug only: overrides the snapshot camera with a free pose (fly camera, bench path). Null restores. */
  setCameraOverride(pose: CameraPose | null): void;
  dispose(): void;
}

export interface EngineOptions {
  /** Force the WebGL2 backend even where WebGPU exists. */
  readonly forceWebGL?: boolean;
}
