import type { AreaId } from '../../lib/contracts';
import type { DashGhostSource, LevelSource } from '../../lib/game';
import type { TerminalStores } from '../../lib/tui/persistence/stores';

/** Where the settings screen goes back to. */
export type SettingsReturn = 'title' | 'pause';

/** What the app shows. One screen at a time. */
export type Screen =
  | { readonly kind: 'boot'; readonly started: number; readonly skippable: boolean }
  | { readonly kind: 'consent' }
  | { readonly kind: 'title' }
  | { readonly kind: 'districts'; readonly highlighted: AreaId }
  | { readonly kind: 'settings'; readonly from: SettingsReturn; readonly row: number }
  | { readonly kind: 'playing' }
  | { readonly kind: 'paused' }
  | { readonly kind: 'credits' };

export type ScreenKind = Screen['kind'];

/** Timing numbers a benchmark run reports. */
export interface BenchResult {
  readonly seconds: number;
  readonly frames: number;
  /** Frames the app drew per second. */
  readonly appFps: number;
  /** tui's own measure of frames the terminal got in the last second. */
  readonly terminalFps: number;
  readonly renderMsAverage: number;
  readonly renderMsWorst: number;
  readonly columns: number;
  readonly rows: number;
}

export interface BenchOptions {
  readonly seconds: number;
  readonly onDone: (result: BenchResult) => void;
}

export interface GlossAppOptions {
  readonly stores: TerminalStores;
  readonly levels: LevelSource;
  /** Dash's ghosts. Tests pass `() => null`. */
  readonly dashGhosts?: DashGhostSource;
  /** Writes the terminal bell. Only called when the bell setting is on. */
  readonly bell?: () => void;
  /** Title menu Quit. */
  readonly onQuit: () => void;
  /** Show the measured frame rate in the HUD. */
  readonly showFps?: boolean;
  /** Skip the boot and menus and start free roam in this area (`--area`). */
  readonly startArea?: AreaId;
  /** Skip menus, run a new game with scripted input, then report. */
  readonly bench?: BenchOptions;
}
