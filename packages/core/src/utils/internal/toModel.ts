import type { Embedder } from "src/types/Embedder";
import type { Model } from "src/types/Model";
import type { Unavailable } from "src/types/Unavailable";
import { SOON } from "src/utils/internal/SOON";

const isWhole = (vectors: number[][], texts: string[]) =>
  vectors.length === texts.length &&
  vectors.every(
    (vector) =>
      vector.length > 0 && vector.every((one) => Number.isFinite(one)),
  );

/** An embedder as a model whose answer is a list of vectors. So the limits, the second model and the bill are the same for both. */
export const toModel = ({ embed, price }: Embedder): Model => ({
  price: price === null ? null : { ...price, out: 0 },
  ask: async ({ say, signal }) => {
    const texts = say.flatMap((part) => {
      if (part.type === "text") {
        return [part.text];
      }

      return [];
    });

    const embedded = await embed({ texts, signal });

    if (embedded.status !== "said") {
      return embedded;
    }

    const { cost, vectors } = embedded;

    if (!isWhole(vectors, texts)) {
      // It was paid for, and nobody knows which vector is for which text.
      return {
        status: "unavailable",
        because: "broken",
        again: { in: SOON },
        code: "not one vector for each text",
        cost,
      } satisfies Unavailable;
    }

    return { status: "said", value: vectors, cost };
  },
});
