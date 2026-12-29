import type { AnyPrompt, SchemaInput, SchemaOutput } from "@priemskiyyy/muse";
import type { Effect } from "effect";
import type { Failure } from "src/types/Failure";

/**
 * Asks one prompt. The value is the data that passed the schema and the checks.
 *
 * @example
 * ```ts
 * const writeFact = (ask: EffectAsk<typeof fact>) =>
 *   ask({ topic: "space" }).pipe(Effect.catchTag("refused", () => Effect.succeed(null)));
 * ```
 */
export type EffectAsk<One extends AnyPrompt> = <
  Purpose extends string | undefined = undefined,
>(
  input: SchemaInput<One["input"]>,
  options?: { for?: Purpose },
) => Effect.Effect<SchemaOutput<One["output"]>, Failure<{ for: Purpose }>>;
