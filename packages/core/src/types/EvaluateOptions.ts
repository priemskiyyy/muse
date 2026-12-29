import type { Measure } from "src/types/Measure";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { SchemaInput } from "src/types/SchemaInput";
import type { Muse } from "src/utils/Muse";

/**
 * What `evaluate` needs: a prompt, some questions to it, and what a good answer is.
 *
 * @example
 * ```ts
 * const options = {
 *   muse,
 *   prompt: "fact",
 *   examples: [{ topic: "space" }, { topic: "moss" }],
 *   measures: { short: ({ data }) => data.text.length <= 120 },
 *   most: { usd: 0.5 },
 * };
 * ```
 */
export type EvaluateOptions<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  Name extends keyof Asked & string,
> = {
  muse: Muse<All, Asked>;
  prompt: Name;
  examples: SchemaInput<Asked[Name]["input"]>[];
  measures?: { [measure: string]: Measure<Asked, Name> };
  /** For all of it together, in dollars. Whatever would be above it is not asked. */
  most: { usd: number };
  /** How often each example is asked, because a model says something else every time. The default is 1. */
  times?: number;
  /** How many questions run together. The default is 4. */
  atOnce?: number;
};
