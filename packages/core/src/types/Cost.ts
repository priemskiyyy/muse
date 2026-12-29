import type { Tokens } from "src/types/Tokens";

/**
 * What something cost. `null` means that nobody knows, and never that it was free.
 *
 * @example
 * ```ts
 * const cost: Cost = { usd: 0.0003, tokens: { in: 100, out: 50 } };
 * const lost: Cost = { usd: null, tokens: null };
 * ```
 */
export type Cost = { usd: number | null; tokens: Tokens | null };
