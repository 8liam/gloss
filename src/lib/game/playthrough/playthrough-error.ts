/** A playthrough stalled. `message` names the area, leg or quest and carries the diagnostics. */
export class PlaythroughError extends Error {
  constructor(
    readonly reason: string,
    readonly diagnostics: readonly string[],
  ) {
    super([reason, ...diagnostics.map((d) => `  ${d}`)].join('\n'));
    this.name = 'PlaythroughError';
  }
}
