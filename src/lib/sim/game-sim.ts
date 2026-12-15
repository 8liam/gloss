import { PlayerController, vec3, type Settings, type Vec3, type World } from '@unsurf/cs-movement';
import {
  createMovementSettings,
  PHYSICS_DT,
  type EntityOf,
  type EventBus,
  type InputFrame,
  type Level,
  type SimSnapshot,
  type Vec3Tuple,
} from '../contracts';
import { createFlattener, type Flattener } from './flatteners/flattener';
import { FLATTENER } from './flatteners/flatteners.config';
import { Strikes } from './flatteners/strikes';
import { GlossField } from './gloss/gloss-field';
import { GlossMeter } from './gloss/gloss-meter';
import { GLOSS_PAINT } from './gloss/gloss.config';
import { createPaintableTest } from './gloss/paintable-mask';
import { Pickups } from './pickups/pickups';
import { MovementTracker } from './player/movement-tracker';
import { SURF_PROBE_DISTANCE } from './player/player.config';
import type { Ghost } from './routes/ghost';
import { RouteTracker } from './routes/route-tracker';
import { SIM_TICK_HZ } from './sim.config';
import type { GameSimOptions } from './sim.types';
import { TriggerTracker } from './triggers/trigger-tracker';
import { buildWorld } from './world/build-world';
import { lerp } from '../../utils/math/scalar';
import { distance3 } from '../../utils/math/tuple';

type RespawnPoint = EntityOf<'spawn'> | EntityOf<'checkpoint'>;

const tuple = (v: Vec3): Vec3Tuple => [v.x, v.y, v.z];

/**
 * Headless game simulation for one level. One `step` is one physics tick.
 * Node-safe: no DOM, no renderer. Presentation reads `snapshot()` and
 * listens on the EventBus.
 */
export class GameSim {
  readonly world: World;
  private readonly settings: Settings = createMovementSettings();
  private controller: PlayerController;
  private readonly movement = new MovementTracker();
  private readonly meter = new GlossMeter();
  readonly glossField: GlossField;
  private readonly triggers: TriggerTracker;
  private readonly flatteners: Flattener[];
  private readonly strikes = new Strikes();
  private readonly pickups: Pickups;
  private readonly routes: RouteTracker;
  private readonly respawnPoints = new Map<string, RespawnPoint>();
  private readonly interactables: EntityOf<'interact'>[];
  private readonly restoredMilestones = new Set<number>();
  /** Delivery id to par seconds, from the delivery route with the same id. */
  private readonly deliveryPars: ReadonlyMap<string, number>;
  private checkpoint: RespawnPoint;
  /** Checkpoint id to its place in entity order. Checkpoints only advance forward. The spawn is -1. */
  private readonly checkpointOrder = new Map<string, number>();
  private collectedVersion = -1;
  private collectedCopy: ReadonlySet<string> = new Set();
  private tickCount = 0;
  private interactHeld = false;
  paused = false;

  constructor(
    readonly level: Level,
    readonly bus: EventBus,
    options: GameSimOptions = {},
  ) {
    this.world = buildWorld(level);
    const spawn = level.entities.find((e): e is EntityOf<'spawn'> => e.type === 'spawn');
    if (!spawn) throw new Error(`level "${level.id}" has no spawn`);
    for (const e of level.entities) {
      if (e.type !== 'spawn' && e.type !== 'checkpoint') continue;
      this.respawnPoints.set(e.id, e);
      this.checkpointOrder.set(e.id, e.type === 'spawn' ? -1 : this.checkpointOrder.size);
    }
    this.checkpoint = (options.checkpointId && this.respawnPoints.get(options.checkpointId)) || spawn;
    this.controller = this.spawnController(this.checkpoint);

    this.glossField = new GlossField(level.glossField, createPaintableTest(this.world, level.killPlaneY));
    for (const m of GLOSS_PAINT.milestones) if (this.glossField.restoredPercent >= m) this.restoredMilestones.add(m);
    this.triggers = new TriggerTracker(level.triggers);
    const splines = new Map(level.splines.map((s) => [s.id, s]));
    this.flatteners = level.entities.flatMap((e) => (e.type === 'flattener' ? [createFlattener(e, splines, this.world)] : []));
    this.pickups = new Pickups(level.entities, new Set(options.foundItemIds ?? []), SIM_TICK_HZ);
    this.routes = new RouteTracker(level.routes, level.splines, SIM_TICK_HZ);
    this.interactables = level.entities.filter((e): e is EntityOf<'interact'> => e.type === 'interact');
    this.deliveryPars = deliveryPars(level);
  }

  /** The live controller. Read-only use: the sim owns its input. */
  get player(): PlayerController {
    return this.controller;
  }

  get tick(): number {
    return this.tickCount;
  }

  get glossMeter(): number {
    return this.meter.value;
  }

  get checkpointId(): string {
    return this.checkpoint.id;
  }

  /** The ghost from the last finished route run. The caller serialises and stores it. */
  get lastGhost(): Ghost | null {
    return this.routes.lastGhost;
  }

  /** Race a stored ghost on its route, or stop with null. */
  setGhost(routeId: string, ghost: Ghost | null): void {
    this.routes.setGhost(routeId, ghost);
  }

  setPaused(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    this.bus.emit({ type: 'game/paused', paused });
  }

  private spawnController(point: RespawnPoint): PlayerController {
    const c = new PlayerController(this.world, this.settings, vec3(...point.position));
    c.yaw = point.yaw;
    return c;
  }

  /** Normal of the surf plane under the hull, or null when not surfing. */
  surfNormal(): Vec3Tuple | null {
    const c = this.controller;
    if (!c.surfing) return null;
    const end = vec3(c.origin.x, c.origin.y - SURF_PROBE_DISTANCE, c.origin.z);
    const tr = this.world.trace(c.origin, end, c.mins, c.maxs);
    return tr.normal && tr.fraction < 1 ? tuple(tr.normal) : null;
  }

  /** Facing of the gripped ladder (away from the wall), or null when not on one. */
  ladderFacing(): Vec3Tuple | null {
    const ladder = this.controller.onLadder;
    return ladder ? tuple(ladder.facing) : null;
  }

  /** Top Y of the gripped ladder, or null when not on one. */
  ladderTop(): number | null {
    return this.controller.onLadder?.max.y ?? null;
  }

  /** Respawn at the last checkpoint, or at `checkpointId` (which becomes the checkpoint). */
  respawn(checkpointId?: string): void {
    const point = (checkpointId && this.respawnPoints.get(checkpointId)) || this.checkpoint;
    this.checkpoint = point;
    this.controller = this.spawnController(point);
    this.movement.reset();
    this.triggers.seed(...this.hullBounds());
    this.strikes.reset();
    this.pickups.dropCarried();
    for (const f of this.flatteners) f.reset();
    this.meter.onRespawn();
    this.bus.emit({ type: 'player/respawned', checkpointId: point.id });
    this.emitMeter();
  }

  step(input: InputFrame): void {
    if (this.paused) return;
    if (this.tickCount === 0) this.bus.emit({ type: 'area/entered', area: this.level.id });
    this.tickCount++;
    this.applyInput(input);
    this.controller.tick(PHYSICS_DT);
    this.updateMovementAndGloss();
    this.updateCheckpoints();
    const respawned = this.updateTriggers() || this.updateKillPlane() || this.updateFlatteners();
    if (!respawned) {
      for (const e of this.pickups.update(this.hullCentre())) this.bus.emit(e);
      this.updateInteract(input.interact);
    }
    // Every tick, respawn ticks included, so route time and ghost frames stay in step.
    for (const e of this.routes.update(tuple(this.controller.origin), this.controller.yaw)) this.bus.emit(e);
  }

  /** Returns true when the player fell below the kill plane and respawned. */
  private updateKillPlane(): boolean {
    if (this.controller.origin.y >= this.level.killPlaneY) return false;
    this.respawn();
    return true;
  }

  private applyInput(input: InputFrame): void {
    const i = this.controller.input;
    i.forward = input.forward;
    i.back = input.back;
    i.left = input.left;
    i.right = input.right;
    i.jump = input.jump;
    i.duck = input.duck;
    i.walk = input.walk;
    i.reset = false;
    this.controller.yaw = input.yaw;
    this.controller.pitch = input.pitch;
  }

  private hullCentre(): Vec3Tuple {
    const c = this.controller;
    return [c.origin.x, c.origin.y + (c.mins.y + c.maxs.y) / 2, c.origin.z];
  }

  private updateMovementAndGloss(): void {
    let hopChain = 0;
    let cleanLanding = false;
    for (const e of this.movement.update(this.controller)) {
      switch (e.kind) {
        case 'jumped':
          hopChain = e.chain;
          this.bus.emit({ type: 'player/jumped', speed: e.speed });
          break;
        case 'landed':
          cleanLanding = e.clean;
          this.bus.emit({ type: 'player/landed', speed: e.speed, fallSpeed: e.fallSpeed, clean: e.clean });
          break;
        case 'surf-start':
          this.bus.emit({ type: 'player/surf-start', speed: e.speed });
          break;
        case 'surf-end':
          this.bus.emit({ type: 'player/surf-end', speed: e.speed });
          break;
      }
    }
    const c = this.controller;
    // Climbing counts as moving: a ladder is part of the line, not a stop.
    const speed = c.onLadder ? Math.hypot(c.velocity.x, c.velocity.y, c.velocity.z) : c.horizontalSpeed;
    this.meter.update({ speed, surfing: this.movement.isSurfing, hopChain, cleanLanding }, PHYSICS_DT);
    this.emitMeter();
    this.paintGloss();
  }

  private emitMeter(): void {
    const change = this.meter.takeChange();
    if (change !== null) this.bus.emit({ type: 'gloss/changed', meter: change });
  }

  private paintGloss(): void {
    const meter = this.meter.value;
    if (meter <= GLOSS_PAINT.meterThreshold) return;
    const t = (meter - GLOSS_PAINT.meterThreshold) / (1 - GLOSS_PAINT.meterThreshold);
    const radius = lerp(GLOSS_PAINT.minRadius, GLOSS_PAINT.maxRadius, t);
    this.glossField.paint(this.controller.origin.x, this.controller.origin.z, radius, GLOSS_PAINT.rate * PHYSICS_DT);
    const percent = this.glossField.restoredPercent;
    for (const m of GLOSS_PAINT.milestones) {
      if (percent < m || this.restoredMilestones.has(m)) continue;
      this.restoredMilestones.add(m);
      this.bus.emit({ type: 'area/restored', area: this.level.id, percent: m });
    }
  }

  private updateCheckpoints(): void {
    const centre = this.hullCentre();
    for (const point of this.respawnPoints.values()) {
      if (point.type !== 'checkpoint' || this.orderOf(point.id) <= this.orderOf(this.checkpoint.id)) continue;
      if (distance3(centre, point.position) > point.radius) continue;
      this.checkpoint = point;
      this.bus.emit({ type: 'checkpoint/reached', checkpointId: point.id });
    }
  }

  private orderOf(id: string): number {
    return this.checkpointOrder.get(id) ?? -1;
  }

  /** World-space hull box [min, max]. */
  private hullBounds(): [Vec3Tuple, Vec3Tuple] {
    const c = this.controller;
    return [
      [c.origin.x + c.mins.x, c.origin.y + c.mins.y, c.origin.z + c.mins.z],
      [c.origin.x + c.maxs.x, c.origin.y + c.maxs.y, c.origin.z + c.maxs.z],
    ];
  }

  /** Returns true when a trigger respawned the player. */
  private updateTriggers(): boolean {
    for (const t of this.triggers.update(...this.hullBounds())) {
      switch (t.kind) {
        case 'kill':
        case 'water':
          this.respawn(t.checkpointId);
          return true;
        case 'area-exit':
          if (t.targetArea) this.bus.emit({ type: 'area/exited', area: this.level.id, target: t.targetArea });
          break;
        case 'event':
          this.bus.emit({ type: 'trigger/entered', triggerId: t.id, event: t.event });
          break;
      }
    }
    return false;
  }

  /** Returns true when a second strike respawned the player. */
  private updateFlatteners(): boolean {
    this.strikes.tick(PHYSICS_DT);
    const centre = this.hullCentre();
    for (const f of this.flatteners) {
      const change = f.update(centre, PHYSICS_DT);
      if (change === 'hunting') this.bus.emit({ type: 'flattener/hunting', flattenerId: f.id });
      if (change === 'lost') this.bus.emit({ type: 'flattener/lost', flattenerId: f.id });
    }
    for (const f of this.flatteners) {
      if (!f.seesTarget || distance3(f.position, centre) > FLATTENER.touchRadius) continue;
      const hit = this.strikes.touch();
      if (!hit) continue;
      this.bus.emit({ type: 'flattener/touched', flattenerId: f.id, strike: hit.strike });
      if (hit.strike === 2) {
        this.respawn();
        this.strikes.showSentBack();
        return true;
      }
    }
    return false;
  }

  private updateInteract(pressed: boolean): void {
    const edge = pressed && !this.interactHeld;
    this.interactHeld = pressed;
    if (!edge) return;
    const centre = this.hullCentre();
    const target = this.interactables.find((e) => distance3(centre, e.position) <= e.radius);
    if (target) this.bus.emit({ type: 'interact', entityId: target.id, event: target.event });
  }

  /** A copy of the collected ids, rebuilt only when they change. Older snapshots keep their copy. */
  private collectedSet(): ReadonlySet<string> {
    if (this.collectedVersion !== this.pickups.version) {
      this.collectedCopy = new Set(this.pickups.collected);
      this.collectedVersion = this.pickups.version;
    }
    return this.collectedCopy;
  }

  snapshot(): SimSnapshot {
    const c = this.controller;
    const carrying = this.pickups.carrying;
    const routeTimer = this.routes.timer;
    return {
      tick: this.tickCount,
      area: this.level.id,
      paused: this.paused,
      player: {
        prevPosition: tuple(c.prevPos),
        position: tuple(c.currPos),
        prevEyeHeight: c.prevEye,
        eyeHeight: c.currEye,
        velocity: tuple(c.velocity),
        speed: c.horizontalSpeed,
        yaw: c.yaw,
        pitch: c.pitch,
        onGround: c.onGround,
        surfing: this.movement.isSurfing,
        ducked: c.ducked,
        onLadder: c.onLadder !== null,
        landPunch: c.landPunch,
      },
      glossMeter: this.meter.value,
      strikes: this.strikes.display,
      flatteners: this.flatteners.map((f) => f.snapshot()),
      ghosts: this.routes.activeGhosts.map((g) => g.snapshot()),
      glossField: this.glossField,
      restoredPercent: this.glossField.restoredPercent,
      carryingOrb: carrying?.deliveryId ?? null,
      timer: carrying
        ? { id: carrying.deliveryId, kind: 'delivery', seconds: this.pickups.deliverySeconds, parSeconds: this.deliveryPars.get(carrying.deliveryId) ?? 0 }
        : routeTimer
          ? { ...routeTimer, kind: 'route' }
          : null,
      collected: this.collectedSet(),
    };
  }
}

/**
 * Delivery timers take their par from the 'delivery' route whose id equals
 * the orb's deliveryId. Throws when a delivery has no such route.
 */
function deliveryPars(level: Level): Map<string, number> {
  const pars = new Map<string, number>();
  for (const r of level.routes) if (r.kind === 'delivery') pars.set(r.id, r.parSeconds);
  for (const e of level.entities) {
    if (e.type === 'orb-pickup' && !pars.has(e.deliveryId))
      throw new Error(`level "${level.id}": delivery "${e.deliveryId}" needs a 'delivery' route with id "${e.deliveryId}" for its par`);
  }
  return pars;
}
