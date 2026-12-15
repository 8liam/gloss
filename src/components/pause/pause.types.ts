export interface PauseProps {
  onResume: () => void;
  onSettings: () => void;
  onQuitToTitle: () => void;
  /** Minimize does nothing; the root makes Pip comment. */
  onMinimize: () => void;
  onUiSound: (sound: 'click') => void;
}

export interface PauseView {
  readonly root: HTMLElement;
  focus(): void;
  destroy(): void;
}
