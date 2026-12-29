import type { TapeLine } from "src/types/TapeLine";
import { isFields } from "src/utils/internal/isFields";

/** Whether somebody has changed the file by hand, or gave another one. What a model said is not looked at any closer. */
const isLine = (line: unknown): line is TapeLine =>
  isFields(line) &&
  ["question", "prompt", "model"].every(
    (field) => typeof line[field] === "string",
  ) &&
  isFields(line.said) &&
  typeof line.said.status === "string";

export const readTape = (lines: unknown): TapeLine[] => {
  if (!Array.isArray(lines) || !lines.every(isLine)) {
    throw new TypeError(
      "This is no tape. `tape.lines()` gives one, and a file keeps it as JSON.",
    );
  }

  return lines;
};
