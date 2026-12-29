import type { Day } from "@priemskiyyy/noon";

/**
 * What one prompt has cost with one model on one day.
 *
 * @example
 * ```ts
 * const line: CostLine = {
 *   day: "2026-12-28",
 *   prompt: "fact",
 *   model: "writer",
 *   attempts: 120,
 *   micro: 54_000,
 *   unknown: 1,
 * };
 * ```
 */
export type CostLine = {
  /** In UTC, by the clock of the store. */
  day: Day;
  prompt: string;
  model: string;
  attempts: number;
  /** All of them together, in whole millionths of a dollar. */
  micro: number;
  /** How many of the attempts have a cost that nobody knows. It is not in `micro`, so more than that was spent. */
  unknown: number;
};
