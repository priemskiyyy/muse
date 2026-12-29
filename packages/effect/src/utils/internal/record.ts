import { Effect, Option } from "effect";
import type { Response } from "effect/ai";
import { LanguageModel } from "effect/ai";

const { CurrentProviderTransformer } = LanguageModel;

const PLAIN: LanguageModel.ProviderTransformer = {
  generateText: (generate) => generate,
  streamText: (stream) => stream,
};

/** Writes down what the provider says, before Effect AI reads it. An answer that does not fit is an error there, and an error knows neither the answer nor what it cost. */
export const record =
  (parts: Response.PartEncoded[]) =>
  <Value, Failure, Needs>(work: Effect.Effect<Value, Failure, Needs>) =>
    Effect.serviceOption(CurrentProviderTransformer).pipe(
      Effect.flatMap((found) => {
        // The app may have one of its own, and it stays where it is.
        const own = Option.getOrElse(found, () => PLAIN);

        const hear = <Error, Services>(
          generate: Effect.Effect<Response.PartEncoded[], Error, Services>,
        ) =>
          Effect.map(generate, (said) => {
            parts.push(...said);

            return said;
          });

        return Effect.provideService(work, CurrentProviderTransformer, {
          ...own,
          generateText: (generate, options) =>
            own.generateText(hear(generate), options),
        });
      }),
    );
