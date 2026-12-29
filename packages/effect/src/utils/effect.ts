import type { Asking, Prompts } from "@priemskiyyy/muse";
import type { EffectMuse } from "src/types/EffectMuse";
import type { LooseAsking } from "src/types/internal/LooseAsking";
import { createAsk } from "src/utils/internal/createAsk";
import { createStream } from "src/utils/internal/createStream";
import { mapFields } from "src/utils/internal/mapFields";

/**
 * The same prompts as effects: the checked data is the value, and every other answer an error with a tag. It takes a `Muse`, or what `muse.budget()` gives.
 *
 * Interrupting the fiber stops the model. A `MuseError` is a mistake of the program, so it is a defect.
 *
 * @example
 * ```ts
 * const { ask, stream } = effect(muse);
 *
 * const text = ask.fact({ topic: "space" }).pipe(
 *   Effect.map(({ text }) => text),
 *   Effect.catchTag("unavailable", ({ again }) => Effect.succeed(`Ask again in ${again.in}`)),
 * );
 * ```
 */
export function effect<All extends Prompts>(
  asking: Asking<All>,
): EffectMuse<All>;

export function effect({ ask, stream }: LooseAsking): object {
  return {
    ask: mapFields(ask, createAsk),
    stream: mapFields(stream, createStream),
  };
}
