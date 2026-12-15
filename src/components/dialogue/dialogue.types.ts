import type { CharacterId } from '../../lib/contracts';

export interface DialogueProps {
  /** Called once per line as it starts, for the speaker's voice blip. */
  onBlip: (characterId: CharacterId, text: string) => void;
}

export interface DialogueView {
  readonly root: HTMLElement;
  /** Queue a line. Lines play in order. */
  push(speaker: CharacterId, text: string): void;
  /** Finish the current typewriter, or advance to the next line. */
  advance(): void;
  clear(): void;
  destroy(): void;
}

export interface SpeakerStyle {
  name: string;
  /** Class modifier for the name plate colour. */
  plate: 'aero' | 'lime' | 'aqua' | 'violet' | 'chrome' | 'flat';
}
