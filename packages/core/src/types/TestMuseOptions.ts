import type { Duration } from "src/types/Duration";
import type { Budget } from "src/types/Budget";
import type { Costs } from "src/types/Costs";
import type { Store } from "src/types/Store";

/**
 * What a test may change about your `Muse`. Without it there is no store, no budget and no place for the costs, whatever yours has.
 *
 * @example
 * ```ts
 * const options: TestMuseOptions = { timeout: "20ms", store: createMemoryStore() };
 * ```
 */
export type TestMuseOptions = {
  /** For every prompt, so that nobody waits a minute for a model that says nothing. */
  timeout?: Duration;
  store?: Store;
  costs?: Costs;
  budget?: Budget;
  now?: () => number;
};
