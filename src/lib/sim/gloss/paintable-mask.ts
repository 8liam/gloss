import { STANDABLE_NORMAL, traceBox, vec3, type Brush, type World } from '@unsurf/cs-movement';
import { GLOSS_MASK as M } from './gloss.config';

/** Says whether a gloss cell centre (world XZ) sits over ground the player can reach. */
export type PaintableTest = (x: number, z: number) => boolean;

const bucketOf = (v: number): number => Math.floor(v / M.bucketSize);
const keyOf = (bx: number, bz: number): string => `${bx},${bz}`;

/**
 * A cell is paintable when a point traced straight down from above the
 * highest brush hits a standable surface (normal.y >= STANDABLE_NORMAL)
 * above the kill plane. Cells over the void or under steep walls are not.
 */
export function createPaintableTest(world: World, killPlaneY: number): PaintableTest {
  const buckets = new Map<string, Brush[]>();
  let top = -Infinity;
  for (const b of world.solids) {
    top = Math.max(top, b.max.y);
    for (let bx = bucketOf(b.min.x); bx <= bucketOf(b.max.x); bx++) {
      for (let bz = bucketOf(b.min.z); bz <= bucketOf(b.max.z); bz++) {
        const key = keyOf(bx, bz);
        const list = buckets.get(key);
        if (list) list.push(b);
        else buckets.set(key, [b]);
      }
    }
  }
  const startY = top + M.traceTopMargin;
  const point = vec3();
  return (x, z) => {
    const brushes = buckets.get(keyOf(bucketOf(x), bucketOf(z)));
    if (!brushes || startY <= killPlaneY) return false;
    const tr = traceBox(vec3(x, startY, z), vec3(x, killPlaneY, z), point, point, brushes);
    return tr.fraction < 1 && !tr.startSolid && tr.normal !== null && tr.normal.y >= STANDABLE_NORMAL && tr.endPos.y > killPlaneY;
  };
}
