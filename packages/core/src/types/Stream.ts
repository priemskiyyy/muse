import type { AnyPrompt } from "src/types/AnyPrompt";
import type { Run } from "src/types/Run";
import type { SchemaInput } from "src/types/SchemaInput";
import type { SchemaOutput } from "src/types/SchemaOutput";

/**
 * Asks one prompt and shows the answer while it is written.
 *
 * @example
 * ```ts
 * const show = (stream: Stream<typeof fact>) => stream({ topic: "space" }).get();
 * ```
 */
export type Stream<One extends AnyPrompt> = (
  input: SchemaInput<One["input"]>,
  options?: { signal?: AbortSignal },
) => Run<SchemaOutput<One["output"]>, SchemaInput<One["output"]>>;
