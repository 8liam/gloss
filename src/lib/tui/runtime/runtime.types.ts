import type { AreaId, CharacterId, Dialogue, Objective, Quest } from '../../contracts';
import type { RUNTIME_MODES } from './runtime.config';

export type RuntimeMode = (typeof RUNTIME_MODES)[number];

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

/** The area title card: which area, and how far through its display (0 to 1). */
export interface TitleCard {
  readonly area: AreaId;
  readonly progress: number;
}

/** The objective the HUD and compass follow. */
export interface ActiveTask {
  readonly quest: Quest;
  readonly objective: Objective;
}
