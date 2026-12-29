import type { Taken } from "src/types/Taken";

/**
 * Keeps one answer for each `for`, and lets only one server ask at a time. `testStore` of `@priemskiyyy/muse/testing` checks one.
 *
 * Every call has a `lease`, which is another one for every question. Whoever took too long lost it, and then cannot keep or drop what belongs to somebody else by now.
 *
 * @example
 * ```ts
 * const muse = new Muse({ models, prompts, store: postgres({ driver }) });
 * ```
 */
export type Store = {
  /** Of many who take at once, one gets it. Taking it again with the same `lease` gives more time. */
  take: (ask: {
    key: string;
    /** A fingerprint, and no text. */
    input: string;
    lease: string;
    /** Milliseconds, by the clock of the store, because every server has another one. */
    lasts: number;
  }) => Promise<Taken>;
  /** Changes nothing when the lease went to somebody else. */
  keep: (ask: {
    key: string;
    lease: string;
    value: unknown;
    model: string;
  }) => Promise<void>;
  /** Lets go of a lease or of an answer. Changes nothing when it belongs to somebody else. */
  drop: (ask: { key: string; lease: string }) => Promise<void>;
};
