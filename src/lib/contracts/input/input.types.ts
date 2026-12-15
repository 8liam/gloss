/**
 * One tick of player intent. Real input (keyboard/mouse) and the autopilot
 * both produce these; the simulation consumes only this, never the DOM.
 */
export interface InputFrame {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  duck: boolean;
  walk: boolean;
  interact: boolean;
  /** Absolute view yaw in degrees (library convention). */
  yaw: number;
  /** Absolute view pitch in degrees, clamped by the library. */
  pitch: number;
}
