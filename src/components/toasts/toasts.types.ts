export type ToastVariant = 'aero' | 'flat';

export interface ToastOptions {
  variant?: ToastVariant;
  /** Small heading line. */
  title?: string;
  durationMs?: number;
}

export interface ToastsView {
  readonly root: HTMLElement;
  show(text: string, options?: ToastOptions): void;
  clear(): void;
  /** Cancels every pending timer and removes the toasts. */
  destroy(): void;
}
