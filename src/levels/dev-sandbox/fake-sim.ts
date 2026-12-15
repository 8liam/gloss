import { CatmullRomCurve3, MathUtils, Vector3 } from 'three/webgpu';
import { PHYSICS_DT, type GameEvent, type GlossFieldView, type Level, type SimSnapshot, type Vec3Tuple } from '../../lib/contracts';
import { FAKE_SIM_CONFIG as F } from './dev-sandbox.config';

/**
 * DEV ONLY. Stands in for the sim so the showcase looks alive: moves a fake
 * player along the level's fast-line spline at a fixed 64 Hz tick, paints the
 * gloss field around it and emits occasional landings. No physics.
 */
export interface FakeSim {
  /** Advance by real seconds. Returns the snapshot, the interpolation alpha and any events. */
  step(dt: number): { snapshot: SimSnapshot; alpha: number; events: GameEvent[] };
}

class MutableGlossField implements GlossFieldView {
  readonly cells: Float32Array;
  dirty: { x0: number; z0: number; x1: number; z1: number } | null = null;

  constructor(
    readonly resolution: number,
    readonly boundsMin: readonly [number, number],
    readonly boundsMax: readonly [number, number],
    initial: Float32Array,
  ) {
    this.cells = initial;
  }

  clearDirty(): void {
    this.dirty = null;
  }

  paint(x: number, z: number, radius: number, amount: number): void {
    const res = this.resolution;
    const cw = (this.boundsMax[0] - this.boundsMin[0]) / res;
    const cd = (this.boundsMax[1] - this.boundsMin[1]) / res;
    const cx = (x - this.boundsMin[0]) / cw;
    const cz = (z - this.boundsMin[1]) / cd;
    const rx = radius / cw;
    const rz = radius / cd;
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(res - 1, Math.ceil(cx + rx));
    const z0 = Math.max(0, Math.floor(cz - rz));
    const z1 = Math.min(res - 1, Math.ceil(cz + rz));
    if (x0 > x1 || z0 > z1) return;
    for (let iz = z0; iz <= z1; iz++) {
      for (let ix = x0; ix <= x1; ix++) {
        const d = Math.hypot((ix - cx) / rx, (iz - cz) / rz);
        if (d > 1) continue;
        const i = iz * res + ix;
        this.cells[i] = Math.min(1, (this.cells[i] ?? 0) + amount * (1 - d));
      }
    }
    const d = this.dirty;
    this.dirty = d
      ? { x0: Math.min(d.x0, x0), z0: Math.min(d.z0, z0), x1: Math.max(d.x1, x1), z1: Math.max(d.z1, z1) }
      : { x0, z0, x1, z1 };
  }
}

function initialCells(level: Level): Float32Array {
  const g = level.glossField;
  const res = g.resolution;
  const cells = new Float32Array(res * res).fill(g.initial === 'flat' ? 0 : 1);
  if (g.initial !== 'mixed') return cells;
  const cw = (g.boundsMax[0] - g.boundsMin[0]) / res;
  const cd = (g.boundsMax[1] - g.boundsMin[1]) / res;
  for (const r of g.flatRegions) {
    for (let z = Math.max(0, Math.floor((r.min[1] - g.boundsMin[1]) / cd)); z < Math.min(res, Math.ceil((r.max[1] - g.boundsMin[1]) / cd)); z++) {
      for (let x = Math.max(0, Math.floor((r.min[0] - g.boundsMin[0]) / cw)); x < Math.min(res, Math.ceil((r.max[0] - g.boundsMin[0]) / cw)); x++) {
        cells[z * res + x] = 0;
      }
    }
  }
  return cells;
}

const tuple = (v: Vector3): Vec3Tuple => [v.x, v.y, v.z];

export function createFakeSim(level: Level, paint = true): FakeSim {
  const route = level.routes.find((r) => r.kind === 'fast-line');
  const spline = level.splines.find((s) => s.id === route?.splineId) ?? level.splines[0];
  const points = (spline?.points ?? [[0, 0, 0], [0, 0, -100]]).map((p) => new Vector3(...p));
  const curve = new CatmullRomCurve3(points, true, 'centripetal');
  const length = curve.getLength();
  const field = new MutableGlossField(
    level.glossField.resolution,
    level.glossField.boundsMin,
    level.glossField.boundsMax,
    initialCells(level),
  );
  const flattenerSplines = level.entities.flatMap((e) => {
    if (e.type !== 'flattener') return [];
    const s = level.splines.find((sp) => sp.id === e.splineId);
    return s ? [{ id: e.id, curve: new CatmullRomCurve3(s.points.map((p) => new Vector3(...p)), s.closed) }] : [];
  });

  let accumulator = 0;
  let tick = 0;
  let distance = 0;
  let time = 0;
  let nextLanding = F.landingInterval;
  let punch = 0;
  let prev = curve.getPointAt(0);
  let curr = prev.clone();
  let prevFlat = flattenerSplines.map((f) => f.curve.getPointAt(0));
  let currFlat = prevFlat.map((p) => p.clone());
  let speed: number = F.minSpeed;
  const empty: ReadonlySet<string> = new Set();

  return {
    step(dt) {
      const events: GameEvent[] = [];
      accumulator += dt;
      while (accumulator >= PHYSICS_DT) {
        accumulator -= PHYSICS_DT;
        tick += 1;
        time += PHYSICS_DT;
        const wave = 0.5 - 0.5 * Math.cos((time / F.speedPeriod) * Math.PI * 2);
        speed = MathUtils.lerp(F.minSpeed, F.maxSpeed, wave);
        distance = (distance + speed * PHYSICS_DT) % length;
        prev = curr;
        curr = curve.getPointAt(distance / length);
        prevFlat = currFlat;
        currFlat = flattenerSplines.map((f) => f.curve.getPointAt(((time * F.flattenerSpeed) / f.curve.getLength()) % 1));
        if (paint) field.paint(curr.x, curr.z, F.paintRadius, F.paintRate * wave * PHYSICS_DT);
        punch = Math.max(0, punch - F.landPunch * PHYSICS_DT * 4);
        if (time >= nextLanding) {
          nextLanding += F.landingInterval;
          punch = F.landPunch;
          events.push({ type: 'player/landed', speed, fallSpeed: F.landingFallSpeed, clean: true });
        }
      }
      const t = distance / length;
      const ahead = curve.getPointAt((t + F.lookAhead) % 1).sub(curr);
      const yaw = MathUtils.radToDeg(Math.atan2(-ahead.x, -ahead.z));
      const pitch = MathUtils.clamp(MathUtils.radToDeg(Math.atan2(ahead.y, Math.hypot(ahead.x, ahead.z))) * 0.5 - 4, -30, 30);
      const velocity = curr.clone().sub(prev).divideScalar(PHYSICS_DT);
      const snapshot: SimSnapshot = {
        tick,
        area: level.id,
        paused: false,
        player: {
          prevPosition: tuple(prev),
          position: tuple(curr),
          prevEyeHeight: F.eyeHeight,
          eyeHeight: F.eyeHeight,
          velocity: tuple(velocity),
          speed,
          yaw,
          pitch,
          onGround: true,
          surfing: false,
          ducked: false,
          onLadder: false,
          landPunch: punch,
        },
        glossMeter: 0.5,
        strikes: 0,
        flatteners: flattenerSplines.map((f, i) => ({
          id: f.id,
          hunting: false,
          prevPosition: tuple(prevFlat[i] ?? new Vector3()),
          position: tuple(currFlat[i] ?? new Vector3()),
        })),
        ghosts: [],
        glossField: field,
        restoredPercent: 0,
        carryingOrb: null,
        timer: null,
        collected: empty,
      };
      return { snapshot, alpha: accumulator / PHYSICS_DT, events };
    },
  };
}
