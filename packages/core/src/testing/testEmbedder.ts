import { EMBEDDER_LAWS } from "src/testing/laws/EMBEDDER_LAWS";
import type { EmbedderSuite } from "src/types/EmbedderSuite";

/**
 * Registers every law that an embedder has to keep, with the `test` of your test runner. Your `create` builds the adapter on a provider that does what the scene says, so nobody pays for it.
 *
 * @example
 * ```ts
 * testEmbedder({
 *   name: "my provider",
 *   test,
 *   create: (scene, { price }) => {
 *     const provider = createFakeProvider(scene);
 *
 *     return { ...provider, model: myEmbedder({ fetch: provider.fetch, price }) };
 *   },
 * });
 * ```
 */
export const testEmbedder = ({ create, name, test }: EmbedderSuite) => {
  for (const [about, law] of Object.entries(EMBEDDER_LAWS)) {
    test(`${name}: ${about}`, () => law(create));
  }
};
