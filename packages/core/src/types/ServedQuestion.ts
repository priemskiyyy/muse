import type { Prompts } from "src/types/Prompts";
import type { SchemaInput } from "src/types/SchemaInput";

/**
 * What a stranger asks. The input has passed the schema, and it is still as they sent it, without the fields that the schema passes over.
 *
 * @example
 * ```ts
 * const nameIt = (question: ServedQuestion<{ fact: typeof fact }>) => `fact:${question.input.topic}`;
 * ```
 */
export type ServedQuestion<Open extends Prompts> = {
  [Name in keyof Open & string]: {
    prompt: Name;
    input: SchemaInput<Open[Name]["input"]>;
  };
}[keyof Open & string];
