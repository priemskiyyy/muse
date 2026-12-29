import type { Costs } from "src/types/Costs";
import type { Store } from "src/types/Store";

/**
 * A store that is still there after a restart, so somebody has to throw away what is old.
 *
 * @example
 * ```ts
 * const month = 30 * 24 * 60 * 60 * 1_000;
 *
 * await store.forget(new Date(Date.now() - month));
 * ```
 */
export type LastingStore = Store & {
  /** Deletes every answer that was kept before, and says how many. Whoever asks with the same `for` afterwards asks a model, and pays. */
  forget: (before: Date) => Promise<number>;
  /** What every prompt has cost, in the same database. Give it to the `Muse` as `costs`. */
  costs: Costs;
};
