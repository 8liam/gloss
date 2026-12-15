export interface PipProps {
  /** Called for every line Pip says, so audio can play Pip's blip. */
  onSpeak: (text: string) => void;
}

export interface PipView {
  readonly root: HTMLElement;
  /** Show a line in the bubble. Replaces any current line. */
  say(text: string, durationMs?: number): void;
  /** Current line, or null when the bubble is closed. */
  current(): string | null;
  hide(): void;
  destroy(): void;
}

export type PipTopic = 'minimize' | 'respawn' | 'checkpoint' | 'strike' | 'orb' | 'restored' | 'idle';
