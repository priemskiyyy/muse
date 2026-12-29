import { priceTokens } from "@priemskiyyy/muse";
import type { Embedder } from "@priemskiyyy/muse";
import { embedMany, wrapEmbeddingModel } from "ai";
import type { AiEmbedderOptions } from "src/types/AiEmbedderOptions";
import { readError } from "src/utils/readError";

const UNKNOWN = { usd: null, tokens: null };

const toCost = (price: Embedder["price"], tokens: number) => {
  // That is how the AI SDK says that the provider did not say it.
  if (Number.isNaN(tokens)) {
    return UNKNOWN;
  }

  const used = { in: tokens, out: 0 };

  return {
    usd: priceTokens(price === null ? null : { ...price, out: 0 }, used),
    tokens: used,
  };
};

/**
 * A model of the AI SDK that makes vectors, for `muse.embed`.
 *
 * A provider that takes only so many texts at a time gets them in several requests. When one of these fails, the others may have been paid for, so nobody knows what it cost.
 *
 * @example
 * ```ts
 * const muse = new Muse({
 *   models: { small: aiEmbedder({ model: openai.embedding("text-embedding-3-small"), price: { in: 0.02 } }) },
 *   prompts: {},
 * });
 *
 * await muse.embed(["The moon drifts away", "Bees dance"], { models: ["small"] });
 * ```
 */
export const aiEmbedder = ({ model, price }: AiEmbedderOptions): Embedder => ({
  price,
  embed: async ({ signal, texts }) => {
    let requests = 0;

    try {
      const { embeddings, usage } = await embedMany({
        model: wrapEmbeddingModel({
          model,
          middleware: {
            specificationVersion: "v4",
            wrapEmbed: async ({ doEmbed }) => {
              requests += 1;

              return doEmbed();
            },
          },
        }),
        values: texts,
        // Muse counts the money of every attempt, so it has to see every one.
        maxRetries: 0,
        abortSignal: signal,
        // Without this, a telemetry that somebody has registered gets every text and every vector.
        telemetry: {
          functionId: "embed",
          recordInputs: false,
          recordOutputs: false,
        },
      });

      return {
        status: "said",
        vectors: embeddings,
        cost: toCost(price, usage.tokens),
      };
    } catch (error) {
      return readError(error, { hasWritten: requests > 1 });
    }
  },
});
