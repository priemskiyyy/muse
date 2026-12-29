import type { Model } from "@priemskiyyy/muse";
import { Context, Effect } from "effect";
import type { LanguageModel, Response } from "effect/ai";
import type { ModelOptions } from "src/types/ModelOptions";
import { readExit } from "src/utils/internal/readExit";
import { record } from "src/utils/internal/record";
import { toPart } from "src/utils/internal/toPart";
import { toSchema } from "src/utils/internal/toSchema";

/**
 * A model that is configured in Effect AI, for Muse. Effect AI gives a typed answer only at once, so with this one an answer does not grow: it comes in one piece.
 *
 * @example
 * ```ts
 * const writer = Effect.gen(function* () {
 *   return model(yield* LanguageModel.LanguageModel, {
 *     price: { in: 0.25, out: 2 },
 *     limit: (max_output_tokens) => Context.make(OpenAiLanguageModel.Config, { max_output_tokens }),
 *   });
 * }).pipe(Effect.provide(OpenAiLanguageModel.model("gpt-5-mini")));
 * ```
 */
export const model = (
  { generateObject }: LanguageModel.LanguageModel,
  { context = Context.empty(), limit, price }: ModelOptions,
): Model => ({
  price,
  ask: async ({ json, maxTokens, partial, say, signal }) => {
    const parts: Response.PartEncoded[] = [];

    const work = generateObject({
      objectName: "answer",
      prompt: [{ role: "user", content: say.map(toPart) }],
      schema: toSchema(json),
    }).pipe(record(parts), Effect.provideContext(limit(maxTokens)));

    const exit = await Effect.runPromiseExitWith(context)(work, { signal });
    const said = readExit(exit, { parts, price });

    if (said.status === "said") {
      partial?.(said.value);
    }

    return said;
  },
});
