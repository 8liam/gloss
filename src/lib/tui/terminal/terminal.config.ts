/** One-line messages the terminal entry prints on stderr. */
export const TERMINAL_TEXT = {
  noTty: 'gloss: the terminal game needs an interactive terminal (stdin and stdout must be a TTY). Run "npx gloss --web" for the browser build.',
  areaWithBench: 'gloss: --area and --bench cannot be used together. --bench always plays a new game.',
  saveFailed: 'gloss: could not write the save in {dir}, progress since the last good save may be lost:',
} as const;
