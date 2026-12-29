import type { Asking } from "src/types/Asking";
import type { Budget } from "src/types/Budget";
import type { Costs } from "src/types/Costs";
import type { Diagnostic } from "src/types/Diagnostic";
import type { Embed } from "src/types/Embed";
import type { Embedder } from "src/types/Embedder";
import type { OfKind } from "src/types/internal/OfKind";
import type { MemoryBudget } from "src/types/MemoryBudget";
import type { Models } from "src/types/Models";
import type { MuseOptions } from "src/types/MuseOptions";
import type { ObservableValue } from "src/types/ObservableValue";
import type { PromptModels } from "src/types/PromptModels";
import type { Prompts } from "src/types/Prompts";
import type { Quoting } from "src/types/Quoting";
import { createBudget } from "src/utils/createBudget";
import { createAsking } from "src/utils/internal/createAsking";
import { createEmbed } from "src/utils/internal/createEmbed";
import { Desk } from "src/utils/internal/Desk";
import { joinBudgets } from "src/utils/joinBudgets";
import { preparePrompt } from "src/utils/internal/preparePrompt";
import { rankBudget } from "src/utils/internal/rankBudget";
import { splitModels } from "src/utils/internal/splitModels";

type Paid<All, Asked extends Prompts> = Asking<Asked> & {
  embed: Embed<keyof OfKind<All, Embedder> & string>;
};

/**
 * Asks models, and answers with everything that can come of it.
 *
 * @example
 * ```ts
 * const muse = new Muse({ models: { writer, backup }, prompts: { fact } });
 *
 * const text = match(await muse.ask.fact({ topic: "space" }))
 *   .with({ status: "done" }, ({ data }) => data.text)
 *   .with({ status: "refused" }, { status: "cut off" }, () => "Ask for something else")
 *   .with({ status: "invalid" }, ({ issues }) => report(issues))
 *   .with({ status: "too expensive" }, ({ because }) => warn(because))
 *   .with({ status: "unavailable" }, ({ again }) => retry(again.in))
 *   .exhaustive();
 * ```
 */
export class Muse<
  All extends Models,
  Asked extends Prompts<keyof PromptModels<All> & string>,
> {
  /** One function for every prompt. */
  ask: Asking<Asked>["ask"];
  /** The same, with an answer that grows. */
  stream: Asking<Asked>["stream"];
  /** Turns texts into vectors, for finding those that say the same. See `findRepeats`. */
  embed: Embed<keyof OfKind<All, Embedder> & string>;
  /** What the first attempt of every model may cost at most. Asks nobody. */
  quote: Quoting<Asked>;
  models: All;
  prompts: Asked;
  /** What every prompt has cost, day by day, when the Muse was given a place for it. */
  costs: Costs | null;
  /** The last hundred questions: how they ended and what they cost, and no text of any of them. */
  diagnostics: ObservableValue<Diagnostic[]>;
  #open: (
    budget: Budget | null,
  ) => Paid<All, Asked> & { quote: Quoting<Asked> };

  constructor({
    budget: own = null,
    costs = null,
    models,
    now = Date.now,
    prompts,
    store,
  }: MuseOptions<All, Asked>) {
    const { embedders, models: asked } = splitModels(models);

    const list = Object.entries(prompts).map(([name, one]) =>
      preparePrompt(name, one, asked),
    );

    const desk = new Desk({ costs, embedders, now, store });

    this.costs = costs;
    this.models = models;
    this.prompts = prompts;
    this.diagnostics = desk.diagnostics;

    if (own !== null) {
      // Its place comes before those of all runs.
      rankBudget(own);
    }

    this.#open = (one) => {
      const isAlone = one === null || own === null;
      const budget = isAlone ? (one ?? own) : joinBudgets(one, own);

      return {
        ...createAsking(
          { prompts, list },
          {
            ask: (prepared, input, options = {}) =>
              desk.ask(prepared, input, options, budget),
            stream: (prepared, input, options = {}) =>
              desk.stream(prepared, input, options, budget),
            quote: (prepared, input) => desk.quote(prepared, input),
          },
        ),
        embed: createEmbed(desk, budget),
      };
    };

    const { ask, embed, quote, stream } = this.#open(null);

    this.ask = ask;
    this.embed = embed;
    this.quote = quote;
    this.stream = stream;
    // Whoever takes `ask` out of a Muse takes this one, too.
    this.budget = this.budget.bind(this);
  }

  /**
   * One budget for many questions, in dollars, or one of your own such as `purse()`.
   *
   * @example
   * ```ts
   * const video = muse.budget({ usd: 0.5 });
   *
   * await Promise.all(scenes.map((scene) => video.ask.cut(scene)));
   * console.log(video.budget.spent());
   * ```
   */
  budget(of: { usd: number }): Paid<All, Asked> & { budget: MemoryBudget };

  budget<Own extends Budget>(of: Own): Paid<All, Asked> & { budget: Own };

  budget(of: Budget | { usd: number }) {
    const budget = "usd" in of ? createBudget(of) : of;
    const { ask, embed, stream } = this.#open(budget);

    return { ask, embed, stream, budget };
  }
}
