import type { Embedder } from "src/types/Embedder";
import type { EmbedderScene } from "src/types/EmbedderScene";
import type { RunnerTest } from "src/types/RunnerTest";

/**
 * How `testEmbedder` is run. `create` builds your adapter on a provider that does what the scene says, for example with a `fetch` of your own.
 *
 * @example
 * ```ts
 * const suite: EmbedderSuite = {
 *   name: "my provider",
 *   test,
 *   create: (scene, { price }) => {
 *     const provider = createFakeProvider(scene);
 *
 *     return {
 *       model: myEmbedder({ fetch: provider.fetch, price }),
 *       asked: () => provider.requests,
 *       isStopped: () => provider.requests.every(({ signal }) => signal.aborted),
 *     };
 *   },
 * };
 * ```
 */
export type EmbedderSuite = {
  /** Stands before the name of each law. */
  name: string;
  test: RunnerTest;
  create: (
    scene: EmbedderScene,
    options: { price: { in: number } },
  ) => {
    model: Embedder;
    /** Every request, as the provider got it. */
    asked: () => unknown[];
    /** Whether the provider heard that nobody waits any more. */
    isStopped: () => boolean;
  };
};
