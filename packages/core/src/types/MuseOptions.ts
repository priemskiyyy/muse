import type { Budget } from "src/types/Budget";
import type { Costs } from "src/types/Costs";
import type { Models } from "src/types/Models";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { Store } from "src/types/Store";

/**
 * What a `Muse` is made of.
 *
 * @example
 * ```ts
 * const options = { models: { writer }, prompts: { fact }, store };
 * const muse = new Muse(options);
 * ```
 */
export type MuseOptions<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
> = {
  models: All;
  prompts: Asked;
  /** Keeps the answers of questions with a `for`. Without one, a `for` is only good for calls at the same time in one process. */
  store?: Store;
  /** Pays for every question of this `Muse`. One of `muse.budget()` pays, too, so both have to have enough. */
  budget?: Budget | null;
  /** Remembers what every prompt has cost, day by day. */
  costs?: Costs | null;
  /** The clock, for tests. */
  now?: () => number;
};
