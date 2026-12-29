import type { AttackOptions } from "src/types/AttackOptions";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { Muse } from "src/utils/Muse";

/**
 * What `stress` needs. It is what `attack` needs, and how long and how hard.
 *
 * @example
 * ```ts
 * const options = {
 *   muse,
 *   good,
 *   run: (muse: typeof app.muse) => writeFact(muse),
 *   check: ({ results }) => (results.every(Boolean) ? null : "A fact is empty"),
 *   atOnce: 5,
 * };
 * ```
 */
export type StressOptions<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
  Result = unknown,
> = AttackOptions<All, Asked, Result> & {
  /** What has to be true after every history. Gives what is wrong, or `null`. */
  check?: (after: {
    /** What your function gave back, once for each of `atOnce`. */
    results: Result[];
    muse: Muse<All, Asked>;
  }) => string | null | Promise<string | null>;
  /** How many histories. The default is 200. */
  runs?: number;
  /** How many calls of your function begin together. The default is 1. */
  atOnce?: number;
  /** The same seed plays the same histories. Without one, every run has others. */
  seed?: number;
};
