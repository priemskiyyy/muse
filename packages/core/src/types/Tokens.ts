/**
 * What a model read and wrote. `cache` is the part of `in` that the provider had kept, or keeps from now on.
 *
 * @example
 * ```ts
 * const tokens: Tokens = { in: 1_200, out: 80, cache: { read: 1_024, write: 0 } };
 * ```
 */
export type Tokens = {
  in: number;
  out: number;
  cache?: { read: number; write: number };
};
