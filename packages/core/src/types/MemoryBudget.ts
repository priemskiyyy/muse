import type { Budget } from "src/types/Budget";

/**
 * A budget that lives as long as the process. `spent` and `left` are in dollars, and what is held right now is not left.
 *
 * @example
 * ```ts
 * const video = muse.budget({ usd: 0.5 });
 *
 * console.log(video.budget.spent(), video.budget.left());
 * ```
 */
export type MemoryBudget = Budget & {
  spent: () => number;
  left: () => number;
};
