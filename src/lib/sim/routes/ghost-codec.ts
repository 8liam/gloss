import { ID_PATTERN } from '../../contracts';
import type { Ghost } from './ghost';
import {
  GHOST_FIELD_SEPARATOR as SEP,
  GHOST_FORMAT_PREFIX,
  GHOST_FRAME_STRIDE,
  GHOST_POSITION_SCALE,
  GHOST_YAW_SCALE,
} from './routes.config';

/**
 * Compact ghost string: `g1:<routeId>:<tickRate>:<seconds>:<base64>`. The
 * payload is per-channel deltas of quantised values, zigzag + LEB128
 * varints. Lossy to 1/8 unit and 1/16 degree. The caller stores it.
 */

const scaleFor = (channel: number): number => (channel === 3 ? GHOST_YAW_SCALE : GHOST_POSITION_SCALE);

function writeVarint(out: number[], value: number): void {
  let zz = value >= 0 ? value * 2 : -value * 2 - 1;
  while (zz >= 0x80) {
    out.push((zz % 0x80) | 0x80);
    zz = Math.floor(zz / 0x80);
  }
  out.push(zz);
}

function readVarint(bytes: Uint8Array, cursor: { i: number }): number {
  let result = 0;
  let mul = 1;
  for (;;) {
    const b = bytes[cursor.i++];
    if (b === undefined) throw new Error('ghost payload truncated');
    result += (b & 0x7f) * mul;
    if (b < 0x80) break;
    mul *= 0x80;
  }
  return result % 2 === 0 ? result / 2 : -(result + 1) / 2;
}

function toBase64(bytes: readonly number[]): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function serializeGhost(ghost: Ghost): string {
  const bytes: number[] = [];
  const prev = [0, 0, 0, 0];
  for (let i = 0; i < ghost.frames.length; i++) {
    const channel = i % GHOST_FRAME_STRIDE;
    const q = Math.round((ghost.frames[i] ?? 0) * scaleFor(channel));
    writeVarint(bytes, q - (prev[channel] ?? 0));
    prev[channel] = q;
  }
  return [GHOST_FORMAT_PREFIX, ghost.routeId, ghost.tickRate, ghost.seconds, toBase64(bytes)].join(SEP);
}

export function deserializeGhost(text: string): Ghost {
  const parts = text.split(SEP);
  const [prefix, routeId, tickRate, seconds, payload] = parts;
  if (parts.length !== 5 || prefix !== GHOST_FORMAT_PREFIX || routeId === undefined || payload === undefined)
    throw new Error('not a ghost string');
  if (!ID_PATTERN.test(routeId)) throw new Error('ghost route id is invalid');
  const rate = Number(tickRate);
  const secs = Number(seconds);
  if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(secs) || secs < 0) throw new Error('ghost header is invalid');

  const bytes = fromBase64(payload);
  const values: number[] = [];
  const prev = [0, 0, 0, 0];
  const cursor = { i: 0 };
  while (cursor.i < bytes.length) {
    const channel = values.length % GHOST_FRAME_STRIDE;
    const q = (prev[channel] ?? 0) + readVarint(bytes, cursor);
    prev[channel] = q;
    values.push(q / scaleFor(channel));
  }
  if (values.length % GHOST_FRAME_STRIDE !== 0) throw new Error('ghost payload has a partial frame');
  return { routeId, tickRate: rate, seconds: secs, frames: Float32Array.from(values) };
}
