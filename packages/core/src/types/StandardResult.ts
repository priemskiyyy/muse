import type { StandardIssue } from "src/types/StandardIssue";

/**
 * What a Standard Schema answers: the value it read, or what is wrong with it.
 *
 * @example
 * ```ts
 * const result: StandardResult<string> = { value: "Moon" };
 * ```
 */
export type StandardResult<Output = unknown> =
  { value: Output; issues?: undefined } | { issues: ArrayLike<StandardIssue> };
