export interface GlassWindowProps {
  title: string;
  /** Extra class names on the window frame. */
  className?: string;
  /** Shows a close orb in the title bar. */
  onClose?: () => void;
  /** Shows a minimise orb in the title bar. */
  onMinimize?: () => void;
  /** Label for screen readers; defaults to the title. */
  ariaLabel?: string;
  /** Marks the window as a modal dialog. */
  modal?: boolean;
}

export interface GlassWindow {
  readonly root: HTMLElement;
  readonly body: HTMLElement;
  readonly titleEl: HTMLElement;
  /** Gives focus back to the element that opened the window, if it is still on the page. */
  destroy(): void;
}
