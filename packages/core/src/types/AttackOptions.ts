import type { Duration } from "src/types/Duration";
import type { Good } from "src/types/Good";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { Muse } from "src/utils/Muse";

/**
 * What `attack` needs: your `Muse`, your function, and an answer that would be good.
 *
 * @example
 * ```ts
 * const options = {
 *   muse,
 *   good: { fact: { title: "Moon", text: "It drifts away." } },
 *   run: (muse: typeof app.muse) => writeFact(muse),
 * };
 * ```
 */
export type AttackOptions<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  Result = unknown,
> = {
  muse: Muse<All, Asked>;
  /** For every prompt that your function asks. It is what a model says that did not fail. */
  good: NoInfer<Good<Asked>>;
  /** Gets a `Muse` whose models fail. It may answer whatever it wants, and it may not throw. */
  run: (muse: Muse<All, Asked>) => Promise<Result> | Result;
  /** How long your function may take. The default is `"2s"`, and a model that says nothing is left after 30 milliseconds. */
  patience?: Duration;
};
