import type { Readable, Writable } from "node:stream";

/** Where somebody types and reads. */
export type Screen = {
  input: Readable;
  /** For what was asked for. */
  output: Writable;
  /** For everything else. */
  problems: Writable;
  /** Whether a person sits there who could say yes. */
  isAttended: boolean;
};
