import type { UiScreen } from '../ui-root/ui-root.types';

export interface LabEventButton {
  label: string;
  run: () => void;
}

export interface LabOptions {
  screen: UiScreen;
  fastBoot: boolean;
}
