export interface BootTiming {
  /** Milliseconds each status line stays up. */
  stepMs: number;
  /** Pause after the bar fills, before the chime and prompt. */
  holdMs: number;
}

export interface BootStrings {
  osName: string;
  /** Status lines cycled under the bar; "{p}" becomes the percent. */
  status: readonly string[];
  promptTitle: string;
  promptBody: string;
  promptDetail: string;
  allow: string;
  skip: string;
  skipHint: string;
}

export interface BootProps {
  /** Shows the skip button and accepts any key to skip. */
  skippable: boolean;
  strings?: Partial<BootStrings>;
  timing?: Partial<BootTiming>;
  onChime: () => void;
  onUiSound: (sound: 'click' | 'prompt') => void;
  /** Called once, when either "Allow" is pressed or the boot is skipped. */
  onDone: (how: 'allowed' | 'skipped') => void;
}

export interface BootProgress {
  /** Index into the status list. */
  index: number;
  /** 0..100. */
  percent: number;
  /** True once every line has shown. */
  done: boolean;
}

export interface BootView {
  readonly root: HTMLElement;
  destroy(): void;
}
