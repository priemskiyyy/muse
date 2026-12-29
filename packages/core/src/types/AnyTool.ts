import type { DescribedSchema } from "src/types/DescribedSchema";
import type { Tool } from "src/types/Tool";

/**
 * Any tool, for code that takes whichever comes.
 *
 * @example
 * ```ts
 * const describe = ({ about }: AnyTool) => about;
 * ```
 */
export type AnyTool = Omit<Tool<DescribedSchema>, "run"> & {
  // A method and not a property, so that a tool with an input of its own fits in here.
  run(input: unknown, options: { signal: AbortSignal }): unknown;
};
