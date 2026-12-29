import type {
  AnyPrompt,
  Done,
  SchemaInput,
  SchemaOutput,
  Writing,
} from "@priemskiyyy/muse";
import type { Stream } from "effect";
import type { StreamFailure } from "src/types/StreamFailure";

/**
 * Asks one prompt and gives the answer while it is written. The last value is the checked one, and it has the status `done`. Whoever reads slowly gets fewer values, and always the last one.
 *
 * @example
 * ```ts
 * const show = (stream: EffectStream<typeof fact>) =>
 *   stream({ topic: "space" }).pipe(Stream.runForEach((one) => Effect.log(one.status)));
 * ```
 */
export type EffectStream<One extends AnyPrompt> = (
  input: SchemaInput<One["input"]>,
) => Stream.Stream<
  Writing<SchemaInput<One["output"]>> | Done<SchemaOutput<One["output"]>>,
  StreamFailure
>;
