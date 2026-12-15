export type CreditsVariant = 'gloss' | 'flat';

export interface CreditsSection {
  heading: string;
  lines: readonly string[];
}

export interface CreditsProps {
  variant: CreditsVariant;
  onClose: () => void;
  onUiSound: (sound: 'click') => void;
  /** Override the roll, e.g. from story data. */
  sections?: readonly CreditsSection[];
}

export interface CreditsView {
  readonly root: HTMLElement;
  destroy(): void;
}
