import { EMPTY_INPUT_FRAME, EventBus, type GameEvent, type InputFrame } from '../../../src/lib/contracts';
import { GameSim, type GameSimOptions } from '../../../src/lib/sim';
import { loadFixtureCourse } from '../../fixtures/fixture-course';

export interface FixtureRun {
  readonly sim: GameSim;
  readonly events: GameEvent[];
}

/** A fixture-course sim that records every event it emits. */
export function fixtureSim(options: GameSimOptions = {}): FixtureRun {
  const bus = new EventBus((error) => {
    throw error;
  });
  const events: GameEvent[] = [];
  bus.onAny((e) => events.push(e));
  return { sim: new GameSim(loadFixtureCourse(), bus, options), events };
}

export function frame(overrides: Partial<InputFrame> = {}): InputFrame {
  return { ...EMPTY_INPUT_FRAME, ...overrides };
}

export function stepFor(sim: GameSim, seconds: number, input: InputFrame): void {
  const ticks = Math.round(seconds * 64);
  for (let i = 0; i < ticks; i++) sim.step(input);
}

export function ofType<T extends GameEvent['type']>(events: readonly GameEvent[], type: T): Extract<GameEvent, { type: T }>[] {
  return events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);
}
