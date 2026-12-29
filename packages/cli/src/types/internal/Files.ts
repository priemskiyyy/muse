/** The files beside the config. */
export type Files = {
  /** What is in it, or `null` when it is not there. */
  read: (name: string) => unknown;
  /** Writes what `change` makes of what is in it now, and gives that back. So two commands at once do not undo each other. */
  update: <Value>(name: string, change: (now: unknown) => Value) => Value;
};
