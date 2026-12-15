import { describe, expect, it } from 'vitest';
import { TERMINAL_TEXT } from '../../../src/lib/tui/terminal/terminal.config';
import { ttyProblem } from '../../../src/lib/tui/terminal/tty-guard';

describe('tty guard', () => {
  it('passes when stdin and stdout are both terminals', () => {
    expect(ttyProblem({ isTTY: true }, { isTTY: true })).toBeNull();
  });

  it('points to --web when either end is a pipe or file', () => {
    expect(ttyProblem({ isTTY: true }, {})).toBe(TERMINAL_TEXT.noTty);
    expect(ttyProblem({}, { isTTY: true })).toBe(TERMINAL_TEXT.noTty);
    expect(ttyProblem({ isTTY: false }, { isTTY: false })).toBe(TERMINAL_TEXT.noTty);
    expect(TERMINAL_TEXT.noTty).toContain('npx gloss --web');
    expect(TERMINAL_TEXT.noTty).not.toContain('\n');
  });
});
