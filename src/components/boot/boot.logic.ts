import type { BootProgress } from './boot.types';

/** Where the boot sequence is after `elapsedMs`. Pure. */
export function bootProgress(elapsedMs: number, stepMs: number, lineCount: number): BootProgress {
  if (lineCount <= 0 || stepMs <= 0) return { index: 0, percent: 100, done: true };
  const total = stepMs * lineCount;
  const clamped = Math.min(Math.max(0, elapsedMs), total);
  const index = Math.min(lineCount - 1, Math.floor(clamped / stepMs));
  return { index, percent: Math.round((clamped / total) * 100), done: elapsedMs >= total };
}

/** Fill "{p}" in a status line. */
export function formatBootLine(line: string, percent: number): string {
  return line.replaceAll('{p}', String(percent));
}
