/**
 * How good a prompt is, in numbers, and without a word of an answer. So it can stand in your repository, and a review sees what a change has done.
 *
 * Every share is from 0 to 1.
 *
 * @example
 * ```ts
 * const report: EvaluationReport = {
 *   answers: 20,
 *   done: 0.95,
 *   others: { refused: 1 },
 *   scores: { short: 0.9 },
 *   repeats: 0.05,
 *   usd: 0.0004,
 *   took: 1_200,
 * };
 * ```
 */
export type EvaluationReport = {
  /** How many questions were asked. */
  answers: number;
  /** The share of the good ones. */
  done: number;
  /** What became of the other ones, and how often. */
  others: { [status: string]: number };
  /** The mean of every measure, or `null` when it had nothing to say. */
  scores: { [measure: string]: number | null };
  /** The share of good answers that say nearly the same as an earlier one. */
  repeats: number;
  /** What one answer has cost, in dollars, and `null` when nobody knows it for one of them. */
  usd: number | null;
  /** How long the one in the middle took, in milliseconds. */
  took: number;
};
