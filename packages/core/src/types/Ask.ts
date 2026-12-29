import type { Answer } from "src/types/Answer";
import type { AnyPrompt } from "src/types/AnyPrompt";
import type { AskOptions } from "src/types/AskOptions";
import type { SchemaInput } from "src/types/SchemaInput";
import type { SchemaOutput } from "src/types/SchemaOutput";

/**
 * Asks one prompt.
 *
 * @example
 * ```ts
 * const writeFact = async (ask: Ask<typeof fact>) => ask({ topic: "space" });
 * ```
 */
export type Ask<One extends AnyPrompt> = <
  Purpose extends AskOptions["for"] = undefined,
  Signal extends AskOptions["signal"] = undefined,
>(
  input: SchemaInput<One["input"]>,
  // Each option has a type of its own, and not all of them one: then a misspelled `signal` would compile, and stop nothing.
  options?: { for?: Purpose; signal?: Signal },
) => Promise<
  Answer<SchemaOutput<One["output"]>, { for: Purpose; signal: Signal }>
>;
