import {
  FNV_OFFSET_BASIS,
  FNV_PRIME,
  MULBERRY_INCREMENT,
  MULBERRY_MIX_MASK,
  MULBERRY_SHIFT_FINAL,
  MULBERRY_SHIFT_FIRST,
  MULBERRY_SHIFT_SECOND,
  UINT32_RANGE,
} from './story.config';

/** Mulberry32: small, fast, deterministic. Same seed, same sequence, in Node and the browser. */
export class StoryRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** Float in [0, 1). */
  next(): number {
    this.state = (this.state + MULBERRY_INCREMENT) >>> 0;
    let t = this.state;
    // `| 1` keeps the multiplier odd.
    t = Math.imul(t ^ (t >>> MULBERRY_SHIFT_FIRST), t | 1);
    t ^= t + Math.imul(t ^ (t >>> MULBERRY_SHIFT_SECOND), t | MULBERRY_MIX_MASK);
    return ((t ^ (t >>> MULBERRY_SHIFT_FINAL)) >>> 0) / UINT32_RANGE;
  }
}

/** Seed for one key's stream: FNV-1a over the key, started from the story seed. */
export function streamSeed(seed: number, key: string): number {
  let hash = (FNV_OFFSET_BASIS ^ seed) >>> 0;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return hash;
}
