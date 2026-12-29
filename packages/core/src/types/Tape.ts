import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { TapeLine } from "src/types/TapeLine";
import type { TestMuseOptions } from "src/types/TestMuseOptions";
import type { Muse } from "src/utils/Muse";

/**
 * Answers of real models that a test can play again. `createTape()` makes one.
 *
 * @example
 * ```ts
 * const tape: Tape = createTape(lines);
 * ```
 */
export type Tape = {
  /** Your `Muse`, which asks only what is not on the tape yet, and keeps what the model says. What is there already is free. */
  record: <
    All extends Models,
    Asked extends Prompts<keyof PromptModels<All> & string>,
  >(
    muse: Muse<All, Asked>,
    options?: TestMuseOptions,
  ) => Muse<All, Asked>;
  /** Your `Muse` without a network. Whatever is not on the tape is `unavailable`, and `code` says why. */
  play: <
    All extends Models,
    Asked extends Prompts<keyof PromptModels<All> & string>,
  >(
    muse: Muse<All, Asked>,
    options?: TestMuseOptions,
  ) => Muse<All, Asked>;
  /** Everything that is on it, for a file. The order is always the same, so a difference is only what is new. */
  lines: () => TapeLine[];
  /** Only what somebody has asked for since it was made. The others are answers to questions that nobody asks any more. */
  used: () => TapeLine[];
};
