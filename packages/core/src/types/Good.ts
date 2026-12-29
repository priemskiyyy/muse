import type { Prompts } from "src/types/Prompts";
import type { SchemaInput } from "src/types/SchemaInput";

/**
 * A good answer for every prompt that your code asks, as a model says it.
 *
 * @example
 * ```ts
 * const good: Good<typeof prompts> = { fact: { title: "Moon", text: "It drifts away." } };
 * ```
 */
export type Good<All extends Prompts> = {
  [Name in keyof All]?: SchemaInput<All[Name]["output"]>;
};
