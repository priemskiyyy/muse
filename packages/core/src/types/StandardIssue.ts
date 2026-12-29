/**
 * One thing that is wrong with a value, and where it is.
 *
 * @example
 * ```ts
 * const issue: StandardIssue = { message: "Expected a number", path: ["price", "amount"] };
 * ```
 */
export type StandardIssue = {
  message: string;
  path?: ArrayLike<PropertyKey | { key: PropertyKey }> | undefined;
};
