import { withTimeout } from "src/testing/internal/withTimeout";
import type { Embedder } from "src/types/Embedder";
import type { Model } from "src/types/Model";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { TestMuseOptions } from "src/types/TestMuseOptions";
import { Muse } from "src/utils/Muse";

type Replace = (name: string, model: Model | Embedder) => Model | Embedder;

/** The same prompts, and other models behind the same names. */
export function replaceModels<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
>(
  muse: Muse<All, Asked>,
  replace: Replace,
  options?: TestMuseOptions,
): Muse<All, Asked>;

export function replaceModels(
  { models, prompts }: { models: Models; prompts: Prompts },
  replace: Replace,
  { timeout, ...options }: TestMuseOptions = {},
): object {
  return new Muse({
    models: Object.fromEntries(
      Object.entries(models).map(([name, one]) => [name, replace(name, one)]),
    ),
    prompts: withTimeout(prompts, timeout),
    ...options,
  });
}
