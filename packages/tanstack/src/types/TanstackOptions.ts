import type { Price } from "@priemskiyyy/muse";
import type { AnyTextAdapter } from "@tanstack/ai";
import type { ModelOptions } from "src/types/ModelOptions";

/**
 * An adapter of TanStack AI, and what its model costs in dollars for a million tokens. `null` says that nobody knows it, and then a limit lets nobody ask this model.
 *
 * `limit` is only for an adapter that Muse does not know. It says how the provider hears that it may not write more, because each of them calls that something else.
 *
 * @example
 * ```ts
 * const options: TanstackOptions = {
 *   adapter: createMyAdapter("my-model"),
 *   price: { in: 0.25, out: 2 },
 *   limit: (tokens) => ({ max_tokens: tokens }),
 * };
 * ```
 */
export type TanstackOptions = {
  adapter: AnyTextAdapter;
  price: Price | null;
  limit?: (tokens: number) => ModelOptions;
};
