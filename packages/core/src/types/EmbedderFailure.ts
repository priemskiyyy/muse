import type { Failure } from "src/types/Failure";

/**
 * How an embedder can fail. It has no words, so none of them can be wrong or cut off.
 *
 * @example
 * ```ts
 * const how: EmbedderFailure = "too busy";
 * ```
 */
export type EmbedderFailure = Extract<
  Failure,
  "too busy" | "offline" | "broken" | "silent"
>;
