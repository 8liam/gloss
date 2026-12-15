import type { PlayerController } from '@unsurf/cs-movement';
import {
  BHOP_CHAIN_MAX_GROUND_TICKS,
  CLEAN_LANDING_MIN_KEPT,
  CLEAN_LANDING_MIN_SPEED,
  JUMP_DETECT_MIN_UP_SPEED,
  SURF_END_GRACE_TICKS,
} from './player.config';

export type MovementEvent =
  | { kind: 'jumped'; speed: number; chain: number }
  | { kind: 'landed'; speed: number; fallSpeed: number; clean: boolean }
  | { kind: 'surf-start'; speed: number }
  | { kind: 'surf-end'; speed: number };

/** Turns per-tick controller state into discrete movement events. */
export class MovementTracker {
  private wasOnGround = false;
  private prevSpeed = 0;
  private prevFallSpeed = 0;
  private groundTicks = 0;
  private surfing = false;
  private ticksSinceSurf = 0;
  /** Consecutive hops with short ground contact. 0 when not hopping. */
  chain = 0;

  reset(): void {
    this.wasOnGround = false;
    this.prevSpeed = 0;
    this.prevFallSpeed = 0;
    this.groundTicks = 0;
    this.surfing = false;
    this.ticksSinceSurf = 0;
    this.chain = 0;
  }

  /** Call once after each controller tick. */
  update(player: PlayerController): MovementEvent[] {
    const events: MovementEvent[] = [];
    const speed = player.horizontalSpeed;
    const onGround = player.onGround;

    if (!this.wasOnGround && onGround) {
      const clean = this.prevSpeed >= CLEAN_LANDING_MIN_SPEED && speed >= this.prevSpeed * CLEAN_LANDING_MIN_KEPT;
      events.push({ kind: 'landed', speed, fallSpeed: this.prevFallSpeed, clean });
      this.groundTicks = 0;
    }
    if (this.wasOnGround && !onGround && player.velocity.y >= JUMP_DETECT_MIN_UP_SPEED) {
      this.chain = this.groundTicks <= BHOP_CHAIN_MAX_GROUND_TICKS ? this.chain + 1 : 1;
      events.push({ kind: 'jumped', speed, chain: this.chain });
    }
    if (onGround) {
      this.groundTicks++;
      if (this.groundTicks > BHOP_CHAIN_MAX_GROUND_TICKS) this.chain = 0;
    }

    if (player.surfing) {
      this.ticksSinceSurf = 0;
      if (!this.surfing) events.push({ kind: 'surf-start', speed });
      this.surfing = true;
    } else if (this.surfing && ++this.ticksSinceSurf > SURF_END_GRACE_TICKS) {
      this.surfing = false;
      events.push({ kind: 'surf-end', speed });
    }

    this.wasOnGround = onGround;
    this.prevSpeed = speed;
    this.prevFallSpeed = Math.max(0, -player.velocity.y);
    return events;
  }

  get isSurfing(): boolean {
    return this.surfing;
  }
}
