import type { CharacterId } from '../../lib/contracts';

export interface DialogueChoice {
  choiceId: string;
  prompt: string;
  options: readonly { value: string; label: string }[];
}

export interface DialogueProps {
  /** Called once per line as it starts, for the speaker's voice blip. */
  onBlip: (characterId: CharacterId, text: string) => void;
  /** The player picked a choice option. The root emits `choice/made`. */
  onChoice: (choiceId: string, option: string) => void;
  /** A dialogue without a choice finished. The root emits `dialogue/ended`. */
  onEnded: (dialogueId: string) => void;
}

export interface DialogueView {
  readonly root: HTMLElement;
  /** Queue a line. Lines play in order. `dialogueId` tags the dialogue the line belongs to. */
  push(speaker: CharacterId, text: string, dialogueId?: string): void;
  /**
   * Offer a choice once the queued lines have played. The queue stays held
   * while the choice is open. Safe to call again for the same dialogue.
   */
  setChoice(dialogueId: string, choice: DialogueChoice): void;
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
