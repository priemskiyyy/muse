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
 *   look: "may",
 * };
 * ```
 */
export type Toolbox = {
  list: { name: string; about: string; json: JsonSchema }[];
  rounds: ToolRound[];
  /**
   * It `may` look something up, or answer. It `must` when only a tool brings it further, so an answer is of no use yet and needs no schema. It is `done` when no calls are left, and has to answer.
   */
  look: "may" | "must" | "done";
};
