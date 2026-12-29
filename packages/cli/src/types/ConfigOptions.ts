import type {
  Models,
  Muse,
  PromptModels,
  Prompts,
  SchemaInput,
} from "@priemskiyyy/muse";
import type { Good, Measure } from "@priemskiyyy/muse/testing";

/**
 * What the command has to know about your app. Only `muse` is needed, and the others are for some of the commands.
 *
 * @example
 * ```ts
 * const options = {
 *   muse,
 *   examples: { fact: [{ topic: "space" }, { topic: "moss" }] },
 *   measures: { fact: { short: ({ data }) => data.text.length <= 120 } },
 *   runs: { writeFact },
 *   good: { fact: { title: "Moon", text: "It drifts away." } },
 * };
 * ```
 */
export type ConfigOptions<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
> = {
  muse: Muse<All, Asked>;
  /** Questions to a prompt, for `muse record` and `muse eval`. Forty or more say something. */
  examples?: {
    [Name in keyof NoInfer<Asked>]?: SchemaInput<Asked[Name]["input"]>[];
  };
  /** What a good answer is, for `muse eval`. */
  measures?: {
    [Name in keyof NoInfer<Asked>]?: {
      [measure: string]: Measure<Asked, Name>;
    };
  };
  /** Functions of your app that ask, for `muse attack`, `muse stress` and `muse record`. They get a `Muse` and run many times, so they may not send a mail. */
  runs?: { [name: string]: (muse: Muse<All, Asked>) => unknown };
  /** What a model says when it does not fail, for `muse attack` and `muse stress`. */
  good?: NoInfer<Good<Asked>>;
  /** Closes your database when the command is done. */
  close?: () => unknown;
};
