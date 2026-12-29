/**
 * One call of a tool in the bill: whether it ran, and how long that took, in milliseconds. What was asked and what came back is not here.
 *
 * `unknown` is a tool that is not there, and nobody repeats the name that the model made up. `too many` came after the last one that the prompt allows.
 *
 * @example
 * ```ts
 * const use: ToolUse = { tool: "weather", status: "ran", took: 120 };
 * ```
 */
export type ToolUse =
  | {
      tool: string;
      status: "ran" | "bad input" | "too long" | "too many";
      took: number;
    }
  | { tool: null; status: "unknown"; took: number };
