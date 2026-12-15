import type { GameEvent, GameEventListener, GameEventOf, GameEventType } from './events.types';

/** Typed synchronous pub/sub. No DOM, safe in Node. A throwing listener never blocks the others. */
export class EventBus {
  constructor(private readonly onListenerError: (error: unknown, event: GameEvent) => void = () => {}) {}

  private readonly listeners = new Map<GameEventType, Set<(event: GameEvent) => void>>();
  private readonly anyListeners = new Set<(event: GameEvent) => void>();

  on<T extends GameEventType>(type: T, listener: GameEventListener<T>): () => void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    const wrapped = listener as (event: GameEvent) => void;
    set.add(wrapped);
    return () => set.delete(wrapped);
  }

  /** Listen to every event, e.g. for recording or debug overlays. */
  onAny(listener: (event: GameEvent) => void): () => void {
    this.anyListeners.add(listener);
    return () => this.anyListeners.delete(listener);
  }

  emit<T extends GameEventType>(event: GameEventOf<T>): void {
    const call = (listener: (e: GameEvent) => void): void => {
      try {
        listener(event);
      } catch (error) {
        this.onListenerError(error, event);
      }
    };
    this.listeners.get(event.type)?.forEach(call);
    this.anyListeners.forEach(call);
  }

  clear(): void {
    this.listeners.clear();
    this.anyListeners.clear();
  }
}
