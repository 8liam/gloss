import { drawShader, type Frame, type Rect } from 'tui';
import { SoftwareRenderer } from '../../lib/tui/render/renderer';
import type { RenderInput } from '../../lib/tui/render/render.types';
import { SCENE_VIEW_CONFIG as C } from './scene-view.config';

/** Pixels for a rect of cells at a render scale. */
export function pixelSize(rect: Rect, renderScale: number): { width: number; height: number } {
  const scale = Math.max(0.25, Math.min(1, renderScale));
  return {
    width: Math.max(1, Math.round(rect.columns * scale)),
    height: Math.max(1, Math.round(rect.rows * C.pixelsPerRow * scale)),
  };
}

function crosshair(color: Int32Array, width: number, height: number): void {
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height / 2);
  const { arm, gap, color: c } = C.crosshair;
  for (let i = gap; i < gap + arm; i++) {
    for (const [x, y] of [
      [cx + i, cy],
      [cx - i, cy],
      [cx, cy + i],
      [cx, cy - i],
    ] as const) {
      if (x >= 0 && y >= 0 && x < width && y < height) color[y * width + x] = c;
    }
  }
}

/**
 * Renders the 3D view and hands it to tui as half-block pixels. The
 * renderer draws at the render scale; the shader samples it up to the
 * rect's full pixel size.
 */
export class SceneView {
  readonly renderer = new SoftwareRenderer();
  /** Milliseconds the last render took, for the benchmark. */
  lastRenderMs = 0;

  draw(frame: Frame, rect: Rect, input: RenderInput, renderScale: number, withCrosshair: boolean): void {
    const { width, height } = pixelSize(rect, renderScale);
    const started = performance.now();
    const color = this.renderer.render(input, width, height);
    if (withCrosshair) crosshair(color, width, height);
    this.lastRenderMs = performance.now() - started;
    const sx = width / rect.columns;
    const sy = height / (rect.rows * C.pixelsPerRow);
    drawShader(frame, rect, (x, y) => color[Math.floor(y * sy) * width + Math.floor(x * sx)] ?? 0);
  }

  /** The cell of `rect` a world point fell on in the last draw, or null when it is off screen, behind the camera or past `maxDepth`. */
  cellOf(rect: Rect, x: number, y: number, z: number, maxDepth: number): { column: number; row: number; depth: number } | null {
    const point = this.renderer.projectPoint(x, y, z, maxDepth);
    const { width, height } = this.renderer;
    if (!point || width === 0 || height === 0) return null;
    const column = Math.floor((point.px / width) * rect.columns);
    const row = Math.floor((point.py / height) * rect.rows);
    if (column < 0 || row < 0 || column >= rect.columns || row >= rect.rows) return null;
    return { column: rect.x + column, row: rect.y + row, depth: point.depth };
  }
}
