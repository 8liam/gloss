import type { CameraPose } from '../engine.types';
import { BENCH_CONFIG as B } from './bench.config';

export interface BenchResult {
  readonly backend: string;
  readonly preset: string;
  readonly seconds: number;
  readonly frames: number;
  readonly avgMs: number;
  readonly p95Ms: number;
  readonly maxMs: number;
  readonly width: number;
  readonly height: number;
  readonly pixelRatio: number;
}

/** Fixed camera orbit at time t (seconds). Deterministic so runs compare. */
export function benchPose(t: number): CameraPose {
  const a = (t / B.path.lapSeconds) * Math.PI * 2;
  const [cx, cy, cz] = B.path.centre;
  const x = cx + Math.sin(a) * B.path.radius;
  const z = cz + Math.cos(a) * B.path.radius;
  // Face the centre: forward = (-sin yaw, -cos yaw) points from camera to centre.
  const yaw = (Math.atan2(x - cx, z - cz) * 180) / Math.PI;
  return { position: [x, cy + B.path.height, z], yaw, pitch: B.path.pitch };
}

/** Parse ?bench / ?bench=N into seconds, or null when absent. */
export function benchSeconds(search: string): number | null {
  const params = new URLSearchParams(search);
  if (!params.has(B.query)) return null;
  const n = Number(params.get(B.query));
  return Number.isFinite(n) && n > 0 ? n : B.defaultSeconds;
}

/** Collects frame times after warmup; finish() computes average and p95. */
export class BenchRecorder {
  private readonly times: number[] = [];
  private frames = 0;
  private last = -1;
  private elapsed = 0;

  constructor(private readonly seconds: number) {}

  /** Call once per rendered frame with the rAF timestamp (ms). Returns false when the run is over. */
  frame(now: number): boolean {
    if (this.last >= 0) {
      const dt = now - this.last;
      this.frames += 1;
      if (this.frames > B.warmupFrames) {
        this.times.push(dt);
        this.elapsed += dt / 1000;
      }
    }
    this.last = now;
    return this.elapsed < this.seconds;
  }

  /** Seconds into the measured run (0 during warmup). */
  get time(): number {
    return this.elapsed;
  }

  finish(meta: Pick<BenchResult, 'backend' | 'preset' | 'width' | 'height' | 'pixelRatio'>): BenchResult {
    const sorted = [...this.times].sort((a, b) => a - b);
    const avg = sorted.reduce((s, v) => s + v, 0) / Math.max(sorted.length, 1);
    const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * B.percentile))] ?? 0;
    const result: BenchResult = {
      ...meta,
      seconds: this.elapsed,
      frames: sorted.length,
      avgMs: Math.round(avg * 100) / 100,
      p95Ms: Math.round(p95 * 100) / 100,
      maxMs: Math.round((sorted[sorted.length - 1] ?? 0) * 100) / 100,
    };
    console.info(`${B.logPrefix} ${JSON.stringify(result)}`);
    return result;
  }
}
