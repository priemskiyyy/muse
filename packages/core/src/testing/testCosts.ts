import { COSTS_LAWS } from "src/testing/laws/COSTS_LAWS";
import type { CostsSuite } from "src/types/CostsSuite";
import { createId } from "src/utils/internal/createId";

/**
 * Registers every law that a place for costs has to keep, with the `test` of your test runner. One that passes loses no cent, however many servers write at once.
 *
 * @example
 * ```ts
 * testCosts({
 *   name: "my costs",
 *   test,
 *   open: () => createMyCosts({ db }),
 *   write: (line) => db.insert("my_costs", line),
 * });
 * ```
 */
export const testCosts = ({ name, open, test, write }: CostsSuite) => {
  for (const [about, law] of Object.entries(COSTS_LAWS)) {
    test(`${name}: ${about}`, async () => {
      await law({
        berlin: await open(),
        tokyo: await open(),
        key: createId(),
        write,
      });
    });
  }
};
