import type { Budget } from "src/types/Budget";
import type { RunnerTest } from "src/types/RunnerTest";

/**
 * How `testBudget` is run.
 *
 * @example
 * ```ts
 * const suite: BudgetSuite = { name: "memory", test, create: createBudget };
 * ```
 */
export type BudgetSuite = {
  /** Stands before the name of each law. */
  name: string;
  test: RunnerTest;
  /** A new budget with this much in it. */
  create: (of: { usd: number }) => Budget | Promise<Budget>;
};
