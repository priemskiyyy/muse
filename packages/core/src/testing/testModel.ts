import { MODEL_LAWS } from "src/testing/laws/MODEL_LAWS";
import type { ModelSuite } from "src/types/ModelSuite";

/**
 * Registers every law that an adapter has to keep, with the `test` of your test runner. Your `create` builds the adapter on a provider that does what the scene says, so nobody pays for it.
 *
 * @example
 * ```ts
 * testModel({
 *   name: "my provider",
 *   test,
 *   create: (scene, { price }) => {
 *     const provider = createFakeProvider(scene);
 *
 *     return { ...provider, model: myProvider({ fetch: provider.fetch, price }) };
 *   },
 * });
 * ```
 */
export const testModel = ({ create, name, test }: ModelSuite) => {
  for (const [about, law] of Object.entries(MODEL_LAWS)) {
    test(`${name}: ${about}`, () => law(create));
  }
};
