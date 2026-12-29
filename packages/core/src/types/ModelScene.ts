import type { Tokens } from "src/types/Tokens";

/**
 * What the provider behind an adapter does. `value` is what a good one says, and `tokens` is what it reports.
 *
 * `refused` and `cut off` report tokens, too, because they were paid for. One that is `offline` has lost the line, and one that is `broken` answers with a 500, so nobody knows what they cost. A `silent` one accepts the question and never answers.
 *
 * One that has `called` a tool does so while no result is in the question, and with one it says `value`. An adapter without `tools` is never asked to play that.
 *
 * @example
 * ```ts
 * const scene: ModelScene = {
 *   does: "said",
 *   value: { title: "Moon" },
 *   call: { name: "weather", input: { city: "Berlin" } },
 *   tokens: { in: 100, out: 50 },
 * };
 * ```
 */
export type ModelScene = {
  does:
    | "said"
    | "called"
    | "garbled"
    | "refused"
    | "cut off"
    | "too busy"
    | "offline"
    | "broken"
    | "silent";
  value: { [field: string]: unknown };
  call: { name: string; input: { [field: string]: unknown } };
  tokens: Tokens;
};
