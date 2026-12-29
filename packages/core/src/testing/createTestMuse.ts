import { createMockEmbedder } from "src/mock/createMockEmbedder";
import { createMockModel } from "src/mock/createMockModel";
import { withTimeout } from "src/testing/internal/withTimeout";
import type { MockEmbedder } from "src/types/MockEmbedder";
import type { MockModel } from "src/types/MockModel";
import type { MockOptions } from "src/types/MockOptions";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { TestMuse } from "src/types/TestMuse";
import type { TestMuseOptions } from "src/types/TestMuseOptions";
import { isEmbedder } from "src/utils/internal/isEmbedder";
import { Muse } from "src/utils/Muse";

type Speak = (value: unknown, how?: MockOptions) => void;

/**
 * Your `Muse`, with models that say what the test says. The prompts and the prices are yours, so what goes to a model, what is checked and what is too expensive stays the same.
 *
 * @example
 * ```ts
 * const { muse, say, models } = createTestMuse(app.muse);
 *
 * say.fact({ title: "Moon", text: "It drifts away." });
 * models.backup.fail("refused");
 *
 * expect(await writeFact(muse)).toBe("It drifts away.");
 * ```
 */
export function createTestMuse<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
>(muse: Muse<All, Asked>, options?: TestMuseOptions): TestMuse<All, Asked>;

export function createTestMuse(
  { models, prompts }: { models: Models; prompts: Prompts },
  { timeout, ...options }: TestMuseOptions = {},
): object {
  const writers: { [name: string]: MockModel } = {};
  const embedders: { [name: string]: MockEmbedder } = {};

  for (const [name, one] of Object.entries(models)) {
    if (isEmbedder(one)) {
      embedders[name] = createMockEmbedder(one);
    } else {
      writers[name] = createMockModel(one);
    }
  }

  const mocks = { ...writers, ...embedders };

  const say: { [prompt: string]: Speak } = {};
  const call: { [prompt: string]: { [tool: string]: Speak } } = {};

  for (const [prompt, one] of Object.entries(prompts)) {
    const {
      models: [first],
      tools = {},
    } = one;

    say[prompt] = (value, how) =>
      writers[first]?.say(value, { ...how, prompt });

    call[prompt] = Object.fromEntries(
      Object.keys(tools).map((tool): [string, Speak] => [
        tool,
        (input, how) => writers[first]?.call(tool, input, { ...how, prompt }),
      ]),
    );
  }

  const muse = new Muse({
    models: Object.fromEntries(
      Object.entries(mocks).map(([name, { model }]) => [name, model]),
    ),
    prompts: withTimeout(prompts, timeout),
    ...options,
  });

  return { muse, say, call, models: mocks };
}
