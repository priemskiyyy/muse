import type { Embedded } from "src/types/Embedded";
import type { Price } from "src/types/Price";

/**
 * A model that turns texts into vectors, which is what `aiEmbedder` and its siblings give. It stands in `models` beside the others.
 *
 * It asks once, or once for every pack when a provider takes no more texts at a time. `testEmbedder` of `@priemskiyyy/muse/testing` checks one.
 *
 * @example
 * ```ts
 * const lengths: Embedder = {
 *   price: { in: 0 },
 *   embed: async ({ texts }) => ({
 *     status: "said",
 *     vectors: texts.map(({ length }) => [length]),
 *     cost: { usd: 0, tokens: null },
 *   }),
 * };
 * ```
 */
export type Embedder = {
  /** Dollars for a million tokens. `null` when nobody knows it, and then it is never asked where there is a limit. */
  price: Pick<Price, "in"> | null;
  embed: (question: {
    texts: string[];
    signal: AbortSignal;
  }) => Promise<Embedded>;
};
