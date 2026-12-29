import type { AnyPrompt } from "src/types/AnyPrompt";

/**
 * Prompts by their names, which become `muse.ask.<name>`.
 *
 * @example
 * ```ts
 * const prompts: Prompts<"writer" | "backup"> = { fact, title };
 * ```
 */
export type Prompts<Model extends string = string> = {
  [name: string]: AnyPrompt<Model>;
};
