/**
 * What it costs to keep a text at the provider and to read it there again, in dollars for a million tokens.
 *
 * @example
 * ```ts
 * const cache: CachePrice = { read: 0.1, write: 1.25 };
 * ```
 */
export type CachePrice = { read: number; write: number };
