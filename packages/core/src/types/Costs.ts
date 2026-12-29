import type { CostLine } from "src/types/CostLine";

/**
 * Remembers what every prompt has cost, day by day, and no word of any question. `testCosts` of `@priemskiyyy/muse/testing` checks one.
 *
 * @example
 * ```ts
 * const store = postgres({ sql });
 * const muse = new Muse({ models, prompts, store, costs: store.costs });
 *
 * const week = await store.costs.read({ days: 7 });
 * ```
 */
export type Costs = {
  /** Adds to what is there for today. A line has a prompt and a model that no other one of the same call has. */
  add: (lines: Omit<CostLine, "day">[]) => Promise<void>;
  /** The last days, and today is one of them. */
  read: (last: { days: number }) => Promise<CostLine[]>;
};
