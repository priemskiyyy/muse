/**
 * Says what is wrong with an answer that a schema cannot see, or `null`.
 *
 * @example
 * ```ts
 * const isShorter: Check<{ text: string }, { text: string }> = ({ input, data }) =>
 *   data.text.length < input.text.length ? null : "It is not shorter";
 * ```
 */
export type Check<Input, Data> = (one: {
  input: Input;
  data: Data;
}) => string | null;
