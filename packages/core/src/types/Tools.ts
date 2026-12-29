import type { AnyTool } from "src/types/AnyTool";

/**
 * Tools by the names that the model calls them by.
 *
 * @example
 * ```ts
 * const tools: Tools = { weather, search };
 * ```
 */
export type Tools = { [name: string]: AnyTool };
