/**
 * What the first attempt of a model may cost at most, in dollars. `null` when nobody knows. After a `repair` it reads its last answer, too, so that attempt may cost more.
 *
 * @example
 * ```ts
 * const quote: Quote = { model: "writer", most: { usd: 0.0021 } };
 * ```
 */
export type Quote = { model: string; most: { usd: number } | null };
