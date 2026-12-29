import type { JsonSchema } from "src/types/JsonSchema";
import type { ToolRound } from "src/types/ToolRound";

/**
 * What a model may look up, and what it has looked up so far.
 *
 * @example
 * ```ts
 * const box: Toolbox = {
 *   list: [{ name: "weather", about: "The weather in a city", json: { type: "object" } }],
 *   rounds: [],
 *   isOpen: true,
 * };
 * ```
 */
export type Toolbox = {
  list: { name: string; about: string; json: JsonSchema }[];
  rounds: ToolRound[];
  /** `false` when it may look up nothing more, and has to answer. */
  isOpen: boolean;
};
