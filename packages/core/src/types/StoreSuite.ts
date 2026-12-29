import type { RunnerTest } from "src/types/RunnerTest";
import type { Store } from "src/types/Store";

/**
 * How `testStore` is run.
 *
 * @example
 * ```ts
 * const suite: StoreSuite = { name: "postgres", test, open: () => postgres({ driver }) };
 * ```
 */
export type StoreSuite = {
  /** Stands before the name of each law. */
  name: string;
  test: RunnerTest;
  /** Opens the same store once more, as another server does. Every law has keys of its own, so nobody has to clean up. */
  open: () => Store | Promise<Store>;
};
