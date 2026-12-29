import type { CachePrice } from "src/types/CachePrice";

/**
 * What a model costs, in dollars: for a million tokens, and for one picture. A question with a picture needs `image`, or nobody can say what it may cost.
 *
 * `cache` is for tokens that the provider keeps for the next question. Without it, reading them costs as much as others, so a cost is too high and never too low. Writing them is mostly dearer, so without it nobody knows that cost.
 *
 * @example
 * ```ts
 * const price: Price = { in: 1, out: 4, cache: { read: 0.1, write: 1.25 }, image: 0.003 };
 * ```
 */
export type Price = {
  in: number;
  out: number;
  cache?: CachePrice;
  image?: number;
};
