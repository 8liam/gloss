import type { CharacterId } from '../../contracts';
import type { Dialogue } from '../../contracts';

/** A short message in the corner: Pip, a citizen, or the system. */
export interface Toast {
  readonly speaker: CharacterId | 'system';
  readonly text: string;
  /** Runtime clock second when it goes away. */
  readonly until: number;
}

/** What the dialogue box shows: one line at a time, then the choice. */
export interface DialogueView {
  readonly id: string;
  readonly speaker: CharacterId;
  readonly text: string;
  readonly index: number;
  readonly count: number;
  /** Shown once the last line is up. */
  readonly choice: NonNullable<Dialogue['choice']> | null;
}
