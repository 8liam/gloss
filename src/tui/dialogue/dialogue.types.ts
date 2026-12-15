import type { DialogueView } from '../../lib/tui/runtime/runtime.types';

export interface DialogueBoxProps {
  readonly view: DialogueView;
  readonly onChoose: (option: string) => void;
}
