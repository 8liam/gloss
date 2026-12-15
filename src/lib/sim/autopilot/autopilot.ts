import { EMPTY_INPUT_FRAME, type InputFrame, type LevelRoute, type LevelSpline, type Vec3Tuple } from '../../contracts';
import { toRadians, wrapDegrees, yawFacing } from '../../../utils/math/angles';
import { SplinePath } from '../spline/spline-path';
import { AUTOPILOT as A } from './autopilot.config';
import type { AutopilotView, HintAction, RouteHint } from './autopilot.types';

/** +1 = left key, -1 = right key. Library yaw grows to the left. */
type Side = 1 | -1;

/**
 * Drives a route spline through the real sim, one InputFrame per tick.
 * Ground: face the lookahead point, hold forward, hold jump (autobhop).
 * Air: strafe-sync. The view follows the velocity and the strafe key on the
 * side of the turn bends it toward the route, which also gains speed.
 * Surf: face the route and hold the strafe key that points into the ramp.
 * Ladder: face the wall, hold forward. Route hints add jumps and ducks.
 */
export class Autopilot {
  private readonly path: SplinePath;
  private readonly hints: { readonly hint: RouteHint; readonly s: number; fired: boolean }[];
  private s = 0;
  private segment = 0;
  private holdJump = true;
  private pendingJump = 0;
  private pendingCrouchJump = false;
  private duckAfterJump = false;
  private duckTicks = 0;
  private side: Side = 1;
  private yaw = 0;
  private ladderIgnoreTicks = 0;
  private readonly fired: string[] = [];

  constructor(route: LevelRoute, spline: LevelSpline) {
    this.path = new SplinePath(spline.points, spline.closed);
    this.hints = route.hints.map((hint) => ({ hint, s: this.path.arc[hint.at] ?? this.path.length, fired: false }));
  }

  /** Hint actions fired since the last call, as `action@index`. */
  takeFired(): string[] {
    return this.fired.splice(0);
  }

  /** Re-find progress from scratch, e.g. after a respawn. */
  resync(position: Vec3Tuple): void {
    const p = this.path.project(position);
    this.s = p.s;
    this.segment = p.segment;
    this.pendingJump = 0;
    this.pendingCrouchJump = false;
    this.duckAfterJump = false;
    this.duckTicks = 0;
    this.ladderIgnoreTicks = 0;
    for (const h of this.hints) h.fired = h.s - A.hintLead < this.s;
  }

  private advance(position: Vec3Tuple): void {
    const p = this.path.project(position, this.segment - A.searchBack, this.segment + A.searchAhead);
    if (p.s > this.s) {
      this.s = p.s;
      this.segment = p.segment;
    }
    for (const h of this.hints) {
      if (h.fired || this.s < h.s - A.hintLead) continue;
      h.fired = true;
      this.apply(h.hint.action);
      this.fired.push(`${h.hint.action}@${h.hint.at}`);
    }
  }

  private apply(action: HintAction): void {
    switch (action) {
      case 'jump':
        this.pendingJump = A.jumpTicks;
        break;
      case 'duck':
        this.duckTicks = A.duckTicks;
        break;
      case 'hold-jump':
        this.holdJump = true;
        break;
      case 'release-jump':
        this.holdJump = false;
        break;
      case 'crouch-jump':
        this.pendingCrouchJump = true;
        break;
    }
  }

  next(view: AutopilotView): InputFrame {
    const player = view.snapshot.player;
    const pos = player.position;
    this.advance(pos);

    const lookahead = A.lookahead + player.speed * A.lookaheadPerSpeed;
    const target = this.path.pointAt(this.s + lookahead);
    const dx = target[0] - pos[0];
    const dz = target[2] - pos[2];
    const desired = Math.hypot(dx, dz) > A.minSteerDistance ? yawFacing(dx, dz) : this.yaw;
    const frame: InputFrame = { ...EMPTY_INPUT_FRAME, yaw: desired, pitch: 0 };

    if (view.ladderFacing && view.ladderTop !== null && target[1] >= view.ladderTop - A.ladderTopMargin) {
      this.ladderIgnoreTicks = A.ladderRegrabTicks;
    }
    const onLadder = view.ladderFacing !== null && this.ladderIgnoreTicks === 0;
    if (this.ladderIgnoreTicks > 0) this.ladderIgnoreTicks--;

    if (onLadder && view.ladderFacing) {
      frame.yaw = yawFacing(-view.ladderFacing[0], -view.ladderFacing[2]);
      frame.forward = true;
      frame.pitch = A.ladderPitch;
    } else if (view.surfNormal) {
      this.surf(frame, desired, view.surfNormal);
    } else if (player.onGround) {
      frame.forward = true;
      frame.jump = this.holdJump && player.speed >= A.bhopMinSpeed;
      if (this.pendingCrouchJump) {
        this.pendingCrouchJump = false;
        this.duckAfterJump = true;
        frame.jump = true;
      }
      if (this.pendingJump > 0) {
        frame.jump = true;
        this.pendingJump--;
      }
    } else {
      this.airStrafe(frame, desired, player.velocity, player.speed);
      if (this.duckAfterJump) {
        this.duckAfterJump = false;
        this.duckTicks = A.crouchJumpTicks;
      }
    }

    if (this.duckTicks > 0) {
      frame.duck = true;
      this.duckTicks--;
    }
    this.yaw = frame.yaw;
    return frame;
  }

  private airStrafe(frame: InputFrame, desired: number, velocity: Vec3Tuple, speed: number): void {
    frame.jump = this.holdJump;
    if (speed < A.strafeMinSpeed) {
      frame.forward = true;
      return;
    }
    const velYaw = yawFacing(velocity[0], velocity[2]);
    const error = wrapDegrees(desired - velYaw);
    if (Math.abs(error) > A.strafeDeadband) this.side = error > 0 ? 1 : -1;
    frame.yaw = velYaw;
    frame.left = this.side === 1;
    frame.right = this.side === -1;
  }

  private surf(frame: InputFrame, desired: number, normal: Vec3Tuple): void {
    frame.jump = this.holdJump;
    const rad = toRadians(desired);
    // Right vector of the view; the key whose direction points into the ramp holds the line.
    const intoRight = -normal[0] * Math.cos(rad) + normal[2] * Math.sin(rad);
    frame.right = intoRight > 0;
    frame.left = intoRight <= 0;
  }
}
