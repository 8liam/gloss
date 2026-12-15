import { TERMINAL_TEXT } from './terminal.config';

/** The part of a Node stream the guard reads. */
export interface TtyStream {
  readonly isTTY?: boolean;
}

/** Null when both ends are a terminal, else the one-line reason to print before exiting 1. */
export function ttyProblem(stdin: TtyStream, stdout: TtyStream): string | null {
  return stdin.isTTY === true && stdout.isTTY === true ? null : TERMINAL_TEXT.noTty;
}
