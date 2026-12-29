import type { Prompts } from "src/types/Prompts";
import type { Quote } from "src/types/Quote";
import type { SchemaInput } from "src/types/SchemaInput";

/**
 * Says for every prompt what a question may cost, and asks nobody.
 *
 * @example
 * ```ts
 * const [first] = await muse.quote.fact({ topic: "space" });
 * ```
 */
export type Quoting<All extends Prompts> = {
  [Name in keyof All]: (
    input: SchemaInput<All[Name]["input"]>,
  ) => Promise<Quote[]>;
};
