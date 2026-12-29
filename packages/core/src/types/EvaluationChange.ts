/**
 * What became of one number of a report since the last time.
 *
 * @example
 * ```ts
 * const change: EvaluationChange = { what: "short", before: 0.9, after: 0.6, is: "worse" };
 * ```
 */
export type EvaluationChange = {
  /** `done`, `repeats`, `usd`, `took`, or the name of a measure. */
  what: string;
  before: number | null;
  after: number | null;
  /** `same` is also a difference that is as small as chance. `unknown` is a number that is missing on one side. */
  is: "better" | "worse" | "same" | "unknown";
};
