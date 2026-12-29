/** Everything that may stand behind two dashes and is about a command. */
export type Flags = {
  most?: string | undefined;
  times?: string | undefined;
  "at-once"?: string | undefined;
  seed?: string | undefined;
  last?: string | undefined;
  keep?: boolean | undefined;
  again?: boolean | undefined;
  tidy?: boolean | undefined;
  tape?: boolean | undefined;
  show?: boolean | undefined;
};
