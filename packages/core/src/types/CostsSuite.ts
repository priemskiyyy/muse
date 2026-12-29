import type { CostLine } from "src/types/CostLine";
import type { Costs } from "src/types/Costs";
import type { RunnerTest } from "src/types/RunnerTest";

/**
 * How `testCosts` is run.
 *
 * @example
 * ```ts
 * const suite: CostsSuite = {
 *   name: "my costs",
 *   test,
 *   open: () => createMyCosts({ db }),
 *   write: ({ day, prompt, model, attempts, micro, unknown }) =>
 *     db.query("insert into my_costs values ($1, $2, $3, $4, $5, $6)", [
 *       day, prompt, model, attempts, micro, unknown,
 *     ]),
 * };
 * ```
 */
export type CostsSuite = {
  /** Stands before the name of each law. */
  name: string;
  test: RunnerTest;
  /** Opens the same costs once more, as another server does. Every law has a prompt of its own, so nobody has to clean up. */
  open: () => Costs | Promise<Costs>;
  /** Puts a line of another day where the costs are, because no law can wait for a week. */
  write: (line: CostLine) => unknown;
};
