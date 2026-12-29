import type { Budget } from "src/types/Budget";
import { rankBudget } from "src/utils/internal/rankBudget";
import { spendAll } from "src/utils/internal/spendAll";

/** What a joined budget is made of, so that none of them pays twice. */
const PARTS = new WeakMap<Budget, Budget[]>();

/**
 * One budget out of two: both have to pay. Each of them holds its money before the next one is asked, and gives it back when that one cannot pay. The same budget twice pays once.
 *
 * `muse.budget(one)` with a `budget` for the whole `Muse` does the same.
 *
 * @example
 * ```ts
 * const both = joinBudgets(createBudget({ usd: 1 }), purse({ own: app.micros }));
 * ```
 */
export const joinBudgets = (first: Budget, second: Budget): Budget => {
  const all = [first, second].flatMap((one) => PARTS.get(one) ?? [one]);

  // Whoever is new gets its place here, and not in the order in which a sort looks at them.
  const places = [...new Set(all)].map((budget) => ({
    budget,
    rank: rankBudget(budget),
  }));

  const parts = places
    .sort((one, other) => one.rank - other.rank)
    .map(({ budget }) => budget);

  const joined: Budget = {
    spend: (ask, work) => spendAll(parts, ask, work),
  };

  PARTS.set(joined, parts);

  return joined;
};
