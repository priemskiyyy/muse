import type { Model } from "src/types/Model";
import type { ModelScene } from "src/types/ModelScene";
import type { Price } from "src/types/Price";
import type { RunnerTest } from "src/types/RunnerTest";

/**
 * How `testModel` is run. `create` builds your adapter on a provider that does what the scene says, for example with a `fetch` of your own.
 *
 * @example
 * ```ts
 * const suite: ModelSuite = {
 *   name: "my provider",
 *   test,
 *   create: (scene, { price }) => {
 *     const provider = createFakeProvider(scene);
 *
 *     return {
 *       model: myProvider({ fetch: provider.fetch, price }),
 *       asked: () => provider.requests,
 *       isStopped: () => provider.requests.every(({ signal }) => signal.aborted),
 *     };
 *   },
 * };
 * ```
 */
export type ModelSuite = {
  /** Stands before the name of each law. */
  name: string;
  test: RunnerTest;
  create: (
    scene: ModelScene,
    options: { price: Price },
  ) => {
    model: Model;
    /** Every request, as the provider got it. */
    asked: () => unknown[];
    /** Whether the provider heard that nobody waits any more. */
    isStopped: () => boolean;
  };
};
