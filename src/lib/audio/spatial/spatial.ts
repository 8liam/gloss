import { toMetres, type Vec3Tuple } from '../../contracts';
import { glideParam } from '../synth/voices';
import { DEG_TO_RAD, PANNER, POSITION_SMOOTHING } from './spatial.config';

export type Vec3 = readonly [number, number, number];

/** Source units to metres, per axis. Both spaces are Y-up. */
export function sourceToMetres(position: Vec3Tuple): Vec3 {
  return [toMetres(position[0]), toMetres(position[1]), toMetres(position[2])];
}

/**
 * Camera basis for the movement library's convention: yaw and pitch in
 * degrees, forward = (-sin yaw cos pitch, sin pitch, -cos yaw cos pitch).
 */
export function viewBasis(yawDeg: number, pitchDeg: number): { readonly forward: Vec3; readonly up: Vec3 } {
  const yaw = yawDeg * DEG_TO_RAD;
  const pitch = pitchDeg * DEG_TO_RAD;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const forward: Vec3 = [-Math.sin(yaw) * cp, sp, -Math.cos(yaw) * cp];
  const up: Vec3 = [Math.sin(yaw) * sp, cp, Math.cos(yaw) * sp];
  return { forward, up };
}

function setParam(param: AudioParam, value: number, now: number): void {
  // glideParam clears earlier automation, so per-frame calls never grow the param timeline.
  glideParam(param, value, now, POSITION_SMOOTHING);
}

/** Places the listener. Uses AudioParams where present, the legacy setters otherwise (Firefox). */
export function setListenerPose(ctx: BaseAudioContext, position: Vec3, yawDeg: number, pitchDeg: number): void {
  const listener = ctx.listener;
  const { forward, up } = viewBasis(yawDeg, pitchDeg);
  const now = ctx.currentTime;
  if ('positionX' in listener && listener.positionX instanceof AudioParam) {
    setParam(listener.positionX, position[0], now);
    setParam(listener.positionY, position[1], now);
    setParam(listener.positionZ, position[2], now);
    setParam(listener.forwardX, forward[0], now);
    setParam(listener.forwardY, forward[1], now);
    setParam(listener.forwardZ, forward[2], now);
    setParam(listener.upX, up[0], now);
    setParam(listener.upY, up[1], now);
    setParam(listener.upZ, up[2], now);
    return;
  }
  listener.setPosition(position[0], position[1], position[2]);
  listener.setOrientation(forward[0], forward[1], forward[2], up[0], up[1], up[2]);
}

export function createPanner(ctx: BaseAudioContext): PannerNode {
  const panner = ctx.createPanner();
  panner.panningModel = PANNER.panningModel;
  panner.distanceModel = PANNER.distanceModel;
  panner.refDistance = PANNER.refDistance;
  panner.rolloffFactor = PANNER.rolloffFactor;
  return panner;
}

/** Move a panner to a Source-unit position. */
export function setPannerPosition(ctx: BaseAudioContext, panner: PannerNode, position: Vec3Tuple, smooth = true): void {
  const [x, y, z] = sourceToMetres(position);
  if ('positionX' in panner && panner.positionX instanceof AudioParam) {
    if (smooth) {
      const now = ctx.currentTime;
      setParam(panner.positionX, x, now);
      setParam(panner.positionY, y, now);
      setParam(panner.positionZ, z, now);
    } else {
      panner.positionX.value = x;
      panner.positionY.value = y;
      panner.positionZ.value = z;
    }
    return;
  }
  panner.setPosition(x, y, z);
}
