export interface MenuItem<V extends string = string> {
  readonly value: V;
  readonly label: string;
}

export interface MenuProps<V extends string = string> {
  /** Stable id: the list keeps its highlight while drawn every frame. */
  readonly id: string;
  readonly title: string;
  readonly items: readonly MenuItem<V>[];
  /** Lines under the title. */
  readonly lines?: readonly string[];
  /** Hint under the list. */
  readonly hint?: string;
  readonly onPick: (value: V) => void;
}
