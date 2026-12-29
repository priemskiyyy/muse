/**
 * What a store knows about one key, for `toTaken`.
 *
 * @example
 * ```ts
 * const row: StoreRow = { input, lease, left: 60_000, kept: null };
 * ```
 */
export type StoreRow = {
  input: string;
  /** Whose it is. */
  lease: string;
  /** Milliseconds until the lease is over, by the clock of the store. Below zero it was over before. */
  left: number;
  /** The answer as JSON, once there is one. */
  kept: { json: string; model: string } | null;
};
