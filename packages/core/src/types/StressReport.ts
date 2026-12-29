/**
 * What `stress` found. `found` is the shortest history that still goes wrong, one line for each answer of a model. After the last line every model is good.
 *
 * @example
 * ```ts
 * const report: StressReport = {
 *   seed: 42,
 *   runs: 17,
 *   found: { problem: "it threw no fact", history: ["fact asks writer: cut off"] },
 * };
 * ```
 */
export type StressReport = {
  /** Give it back to `stress` to see the same again. */
  seed: number;
  runs: number;
  found: { problem: string; history: string[] } | null;
};
