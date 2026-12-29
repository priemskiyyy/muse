import { BUDGET_LAWS } from "src/testing/laws/BUDGET_LAWS";
import type { BudgetSuite } from "src/types/BudgetSuite";
import { MICRO } from "src/utils/internal/MICRO";

/**
 * Registers every law that a budget has to keep, with the `test` of your test runner. One that passes never lets a question cost more than there is.
 *
 * @example
 * ```ts
 * testBudget({ name: "memory", test, create: createBudget });
 * ```
 */
export const testBudget = ({ create, name, test }: BudgetSuite) => {
  for (const [about, law] of Object.entries(BUDGET_LAWS)) {
    test(`${name}: ${about}`, () =>
      law(async (micro) => create({ usd: micro / MICRO })));
  }
};
