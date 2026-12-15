import type { SettingsStore } from '../../lib/persistence';

export type SettingsTabId = 'graphics' | 'controls' | 'audio' | 'accessibility' | 'physics';

export interface SettingsProps {
  store: SettingsStore;
  onClose: () => void;
  onUiSound: (sound: 'click' | 'toggle' | 'slide') => void;
  initialTab?: SettingsTabId;
}

export interface SettingsView {
  readonly root: HTMLElement;
  selectTab(tab: SettingsTabId): void;
  destroy(): void;
}

export interface SliderSpec {
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
}
