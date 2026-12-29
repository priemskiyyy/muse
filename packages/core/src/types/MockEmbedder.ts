import type { Embedder } from "src/types/Embedder";
import type { EmbedderFailure } from "src/types/EmbedderFailure";

/**
 * An embedder for tests. Texts with the same words get the same vector, and the more words two texts share, the more alike are their vectors.
 *
 * @example
 * ```ts
 * const small: MockEmbedder = createMockEmbedder();
 *
 * small.fail("too busy");
 * ```
 */
export type MockEmbedder = {
  model: Embedder;
  /** The texts of every time that it was asked. */
  asked: string[][];
  /** Fails the next time in this way, and after that it works again. A `silent` one never answers. */
  fail: (how: EmbedderFailure) => void;
};
