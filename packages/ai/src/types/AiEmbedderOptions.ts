import type { Embedder } from "@priemskiyyy/muse";
import type { wrapEmbeddingModel } from "ai";

/**
 * A model of the AI SDK that makes vectors, and what it costs in dollars for a million tokens. `null` says that nobody knows it, and then a limit lets nobody ask this model.
 *
 * It takes the model itself, and not its name as a text, because Muse has to count the requests to it. For the gateway that is `gateway.embeddingModel("openai/text-embedding-3-small")`.
 *
 * @example
 * ```ts
 * const options: AiEmbedderOptions = { model: openai.embedding("text-embedding-3-small"), price: { in: 0.02 } };
 * ```
 */
export type AiEmbedderOptions = {
  model: Parameters<typeof wrapEmbeddingModel>[0]["model"];
  price: Embedder["price"];
};
