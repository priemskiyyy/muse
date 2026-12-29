import type { EmbeddingModelV4 } from "@ai-sdk/provider";
import type { Embedder, Model } from "@priemskiyyy/muse";
import type { LanguageModel } from "ai";
import { ai, aiEmbedder } from "src/index";

declare const model: LanguageModel;

export const writer: Model = ai({ model, price: { in: 0.25, out: 2 } });
export const unknown: Model = ai({ model, price: null });
export const kept: Model = ai({
  model,
  price: { in: 3, out: 15, image: 0.005, cache: { read: 0.3, write: 3.75 } },
});

// @ts-expect-error Whoever does not know the price says so with `null`.
ai({ model });

// @ts-expect-error A price has both sides.
ai({ model, price: { in: 0.25 } });

// @ts-expect-error A setting belongs to the model, and not to Muse.
ai({ model, price: null, temperature: 0.2 });

declare const embedding: EmbeddingModelV4;

export const small: Embedder = aiEmbedder({
  model: embedding,
  price: { in: 0.02 },
});

// @ts-expect-error A name says nothing about how often it was asked.
aiEmbedder({ model: "openai/text-embedding-3-small", price: null });

// @ts-expect-error It writes nothing, so nobody pays for that.
aiEmbedder({ model: embedding, price: { in: 0.02, out: 0 } });

// @ts-expect-error A model that writes is no model that makes vectors.
aiEmbedder({ model, price: null });
