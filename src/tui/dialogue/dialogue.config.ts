export const DIALOGUE_TEXT = {
  next: 'Enter / E  next',
  close: 'Enter / E  close',
  choose: 'Up/Down choose  Enter answer',
  counter: '{i}/{n}',
} as const;

/** Box size: the widest it gets, its side margin, and text rows. */
export const DIALOGUE_LAYOUT = { maxColumns: 96, margin: 2, textRows: 3 } as const;
