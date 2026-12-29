import type { Asking } from "src/types/Asking";
import type { Prompts } from "src/types/Prompts";
import type { SchemaInput } from "src/types/SchemaInput";
import type { SchemaOutput } from "src/types/SchemaOutput";

/**
 * Says how good an answer is, from 0 to 1. `true` is 1, `false` is 0, and `null` is an answer that this measure has nothing to say about.
 *
 * `ask` is for a model as a judge. What it costs comes out of the same limit. A judge is wrong, too, so begin with what code can see.
 *
 * @example
 * ```ts
 * const isShort: Measure<typeof prompts, "fact"> = ({ data }) => data.text.length <= 120;
 * ```
 */
export type Measure<
  Asked extends Prompts,
  Name extends keyof Asked,
> = (answer: {
  input: SchemaInput<Asked[Name]["input"]>;
  data: SchemaOutput<Asked[Name]["output"]>;
  ask: Asking<Asked>["ask"];
}) => boolean | number | null | Promise<boolean | number | null>;
