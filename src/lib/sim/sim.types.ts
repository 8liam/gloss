export interface GameSimOptions {
  /** Checkpoint entity id to start at, e.g. from the save. Defaults to the spawn. */
  readonly checkpointId?: string | null;
  /** Item ids already found (fish, gadget, wallpaper ids from the save). Their entities start collected. */
  readonly foundItemIds?: Iterable<string>;
}
