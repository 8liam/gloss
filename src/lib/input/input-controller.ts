import { ACTION_IDS, type ActionId, type GameSettings, type InputFrame } from '../contracts';
import { DEGREES_PER_COUNT, MOUSE_SPIKE_FILTER as F, PITCH_CLAMP, WHEEL_JUMP_FRAMES } from './input.config';

type InputSettings = GameSettings['input'];

/** Actions that land in the InputFrame as held booleans. */
const FRAME_ACTIONS = ['forward', 'back', 'left', 'right', 'jump', 'duck', 'walk', 'interact'] as const satisfies readonly ActionId[];
type FrameAction = (typeof FRAME_ACTIONS)[number];

export interface InputController {
  /** Current intent. Consumes one wheel-jump pulse. */
  sample(): InputFrame;
  /** Current look angles, degrees. Does not consume input; safe to call every rendered frame. */
  view(): { readonly yaw: number; readonly pitch: number };
  setSettings(settings: InputSettings): void;
  /** Reset view angles, e.g. on spawn. Degrees, library convention. */
  setView(yaw: number, pitch: number): void;
  requestPointerLock(): void;
  readonly locked: boolean;
  /**
   * While on, bound movement keys count without pointer lock, so the game
   * plays from the keyboard when the browser refuses or drops the lock.
   * Mouse look still needs the lock.
   */
  setKeyboardCapture(on: boolean): void;
  /** Fires on keydown of any bound action (pause, respawn, photo-mode...). Returns an unsubscribe. */
  onAction(listener: (action: ActionId) => void): () => void;
  dispose(): void;
}

const isFrameAction = (a: ActionId): a is FrameAction => (FRAME_ACTIONS as readonly ActionId[]).includes(a);

/**
 * Browser input to InputFrame. Pointer lock for mouse look; yaw/pitch in
 * degrees with the library's convention (mouse right lowers yaw, mouse down
 * lowers pitch, pitch clamped to +-PITCH_CLAMP). Keyboard by KeyboardEvent.code
 * through settings.input.keybinds; the mouse wheel also jumps. No sim logic.
 */
export function createInputController(target: HTMLElement, initial: InputSettings): InputController {
  let settings = initial;
  let codeToAction = new Map<string, ActionId>();
  const held = new Set<FrameAction>();
  const listeners = new Set<(action: ActionId) => void>();
  let yaw = 0;
  let pitch = 0;
  let wheelFrames = 0;
  let discardNext = true;
  let lastDx = 0;
  let lastDy = 0;
  let keyboardCapture = false;
  /** Reused so per-frame view reads do not allocate. */
  const viewOut = { yaw: 0, pitch: 0 };

  const rebuildBinds = (): void => {
    codeToAction = new Map(ACTION_IDS.map((action) => [settings.keybinds[action], action]));
  };
  rebuildBinds();

  const locked = (): boolean => document.pointerLockElement === target;
  const capturing = (): boolean => locked() || keyboardCapture;

  const onKeyDown = (e: KeyboardEvent): void => {
    const action = codeToAction.get(e.code);
    if (!action) return;
    // Movement only counts while the mouse or keyboard is captured; bound actions (pause...) still fire.
    if (isFrameAction(action) && capturing()) held.add(action);
    if (!e.repeat) listeners.forEach((l) => l(action));
    if (capturing()) e.preventDefault();
  };
  const onKeyUp = (e: KeyboardEvent): void => {
    const action = codeToAction.get(e.code);
    if (action && isFrameAction(action)) held.delete(action);
  };
  const onBlur = (): void => held.clear();
  const onMouseMove = (e: MouseEvent): void => {
    if (!locked()) return;
    const dx = e.movementX;
    const dy = e.movementY;
    if (discardNext) {
      discardNext = false;
      lastDx = dx;
      lastDy = dy;
      return;
    }
    const spikeX = Math.abs(dx) > F.spike && Math.abs(dx) > F.spikeRatio * Math.abs(lastDx) + F.spikeSlack;
    const spikeY = Math.abs(dy) > F.spike && Math.abs(dy) > F.spikeRatio * Math.abs(lastDy) + F.spikeSlack;
    lastDx = dx;
    lastDy = dy;
    if (spikeX || spikeY || Math.abs(dx) > F.hardLimit || Math.abs(dy) > F.hardLimit) return;
    const sens = settings.sensitivity * DEGREES_PER_COUNT;
    yaw -= dx * sens;
    pitch -= dy * sens * (settings.invertY ? -1 : 1);
    pitch = Math.max(-PITCH_CLAMP, Math.min(PITCH_CLAMP, pitch));
  };
  const onWheel = (e: WheelEvent): void => {
    if (!locked()) return;
    wheelFrames = WHEEL_JUMP_FRAMES;
    e.preventDefault();
  };
  const onLockChange = (): void => {
    discardNext = true;
    if (!capturing()) held.clear();
  };
  const onLockError = (): void => {
    discardNext = true;
    held.clear();
  };
  /** requestPointerLock returns a promise in current browsers, undefined in older ones; both can fail. */
  const requestLock = (): void => {
    try {
      Promise.resolve(target.requestPointerLock()).catch(onLockError);
    } catch {
      onLockError();
    }
  };
  const onClick = (): void => {
    if (!locked()) requestLock();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('pointerlockchange', onLockChange);
  document.addEventListener('pointerlockerror', onLockError);
  target.addEventListener('wheel', onWheel, { passive: false });
  target.addEventListener('click', onClick);

  return {
    sample() {
      const jumpPulse = wheelFrames > 0;
      if (wheelFrames > 0) wheelFrames -= 1;
      return {
        forward: held.has('forward'),
        back: held.has('back'),
        left: held.has('left'),
        right: held.has('right'),
        jump: held.has('jump') || jumpPulse,
        duck: held.has('duck'),
        walk: held.has('walk'),
        interact: held.has('interact'),
        yaw,
        pitch,
      };
    },
    view() {
      viewOut.yaw = yaw;
      viewOut.pitch = pitch;
      return viewOut;
    },
    setSettings(next) {
      settings = next;
      rebuildBinds();
    },
    setView(nextYaw, nextPitch) {
      yaw = nextYaw;
      pitch = Math.max(-PITCH_CLAMP, Math.min(PITCH_CLAMP, nextPitch));
    },
    requestPointerLock() {
      requestLock();
    },
    get locked() {
      return locked();
    },
    setKeyboardCapture(on) {
      keyboardCapture = on;
      if (!capturing()) held.clear();
    },
    onAction(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('pointerlockerror', onLockError);
      target.removeEventListener('wheel', onWheel);
      target.removeEventListener('click', onClick);
      listeners.clear();
      if (locked()) document.exitPointerLock();
    },
  };
}
