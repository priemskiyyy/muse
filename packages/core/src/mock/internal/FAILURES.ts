import type { Failure } from "src/types/Failure";

const ALL: { [How in Failure]: How } = {
  invalid: "invalid",
  garbled: "garbled",
  refused: "refused",
  "cut off": "cut off",
  "too busy": "too busy",
  offline: "offline",
  broken: "broken",
  "wrong tool": "wrong tool",
  silent: "silent",
  throws: "throws",
  "dearer than it said": "dearer than it said",
};

/** Every way to fail. A new one does not compile before it is in here. */
export const FAILURES: Failure[] = Object.values(ALL);
