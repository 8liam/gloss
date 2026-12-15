import type { GameSettings } from '../../lib/contracts';
import type { TerminalPrefs } from '../../lib/tui/persistence/terminal-prefs.schema';
import type { SETTINGS_ROW_IDS } from './settings.config';

export type SettingsRowId = (typeof SETTINGS_ROW_IDS)[number];

/** What the settings screen reads and writes. */
export interface SettingsModel {
  readonly settings: GameSettings;
  readonly prefs: TerminalPrefs;
}

export interface SettingsProps {
  readonly model: SettingsModel;
  /** Highlighted editable row. */
  readonly row: number;
}
