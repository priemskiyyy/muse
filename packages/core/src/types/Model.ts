import type { Price } from "src/types/Price";
import type { Question } from "src/types/Question";
import type { Said } from "src/types/Said";

/**
 * A model that can be asked, which is what an adapter gives.
 *
 * It asks once. An SDK that tries again by itself spends money that Muse does not count, so an adapter switches that off. `testModel` of `@priemskiyyy/muse/testing` checks one.
 *
 * @example
 * ```ts
 * const echo: Model = {
 *   price: { in: 0, out: 0 },
 *   ask: async ({ say }) => ({ status: "said", value: { say }, cost: { usd: 0, tokens: null } }),
 * };
 * ```
 */
export type Model = {
  /** `null` when nobody knows it. Such a model is never asked where there is a limit. */
  price: Price | null;
  /** Whether the adapter can show tools to the model. A prompt with tools takes no model without. */
  tools?: boolean;
  ask: (question: Question) => Promise<Said>;
};
