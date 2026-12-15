import { EMPTY_INPUT_FRAME, type InputFrame } from '../../contracts';
import { PITCH_CLAMP } from '../../input/input.config';
import { HELD_KEYS, MOUSE_STEER, type HeldAction } from './input.config';

/** What the mapper reads each frame: tui's `frame.held`. */
export type HeldReader = (key: string) => boolean;

export interface LookOptions {
  /** Degrees per second at full turn. */
  readonly turnRate: number;
  readonly pitchRateScale: number;
  readonly invertPitch: boolean;
  /** -1..1 yaw stick from the mouse, or 0. */
  readonly mouseSteer: number;
}

export function isHeld(held: HeldReader, action: HeldAction): boolean {
  return HELD_KEYS[action].some((key) => held(key));
}

/** Pointer column to a yaw stick value, -1 (left) .. 1 (right), with a deadzone. */
export function mouseStick(pointerX: number, columns: number): number {
  if (pointerX < 0 || columns <= 0) return 0;
  const half = columns / 2;
  const offset = Math.max(-1, Math.min(1, (pointerX + 0.5 - half) / half));
  const magnitude = Math.abs(offset);
  if (magnitude <= MOUSE_STEER.deadzone) return 0;
  const scaled = Math.pow((magnitude - MOUSE_STEER.deadzone) / (1 - MOUSE_STEER.deadzone), MOUSE_STEER.curve);
  return Math.sign(offset) * scaled;
}

/**
 * Held terminal keys to the contracts' InputFrame. The terminal has no
 * pointer lock, so look is a rate: keys turn the view at `turnRate` degrees
 * per second. Yaw follows the library convention (turning right lowers
 * yaw); pitch is clamped like the browser's.
 */
export class TerminalInputMapper {
  yaw = 0;
  pitch = 0;
  cruise = false;

  /** Take the view from the sim after a spawn, respawn or area change, so the first tick never snaps. */
  sync(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  /** Turn the view by `seconds` of held look keys. Call once per rendered frame. */
  look(held: HeldReader, seconds: number, options: LookOptions): void {
    const turn = (isHeld(held, 'yawRight') ? 1 : 0) - (isHeld(held, 'yawLeft') ? 1 : 0) + options.mouseSteer;
    const clampedTurn = Math.max(-1, Math.min(1, turn));
    this.yaw -= clampedTurn * options.turnRate * seconds;
    this.yaw = ((((this.yaw + 180) % 360) + 360) % 360) - 180;
    const tilt = (isHeld(held, 'pitchUp') ? 1 : 0) - (isHeld(held, 'pitchDown') ? 1 : 0);
    const sign = options.invertPitch ? -1 : 1;
    this.pitch += tilt * sign * options.turnRate * options.pitchRateScale * seconds;
    this.pitch = Math.max(-PITCH_CLAMP, Math.min(PITCH_CLAMP, this.pitch));
  }

  /** The InputFrame for the next tick. `enabled` false sends no movement (menus, dialogue). */
  frame(held: HeldReader, enabled: boolean): InputFrame {
    if (!enabled) return { ...EMPTY_INPUT_FRAME, yaw: this.yaw, pitch: this.pitch };
    return {
      forward: this.cruise || isHeld(held, 'forward'),
      back: isHeld(held, 'back'),
      left: isHeld(held, 'left'),
      right: isHeld(held, 'right'),
      jump: isHeld(held, 'jump'),
      duck: isHeld(held, 'duck'),
      walk: isHeld(held, 'walk'),
      interact: isHeld(held, 'interact'),
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }
}
