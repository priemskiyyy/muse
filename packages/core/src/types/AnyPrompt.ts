import type { AnyCheck } from "src/types/internal/AnyCheck";
import type { DescribedSchema } from "src/types/DescribedSchema";
import type { Part } from "src/types/Part";
import type { Prompt } from "src/types/Prompt";
import type { StandardSchema } from "src/types/StandardSchema";
import type { Tools } from "src/types/Tools";

/**
 * Any prompt, for code that takes whichever comes.
 *
 * @example
 * ```ts
 * const countModels = (prompt: AnyPrompt) => prompt.models.length;
 * ```
 */
export type AnyPrompt<Model extends string = string> = Omit<
  Prompt<StandardSchema, DescribedSchema, Model, Tools>,
  "checks" | "write"
> & {
  checks?: AnyCheck[];
  // A method and not a property, for the same reason as in AnyCheck.
  write(input: unknown): string | Part[];
};
