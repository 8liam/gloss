export interface BootProps {
  /** Seconds since the boot screen appeared. */
  readonly elapsed: number;
  /** After the first run, any key skips. */
  readonly skippable: boolean;
}
