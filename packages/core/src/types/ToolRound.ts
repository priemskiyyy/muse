/**
 * One time that a model looked something up. An adapter shows it to the model again.
 *
 * @example
 * ```ts
 * const round: ToolRound = {
 *   turn: messages,
 *   results: [{ id: "call-1", name: "weather", text: "{\"degrees\":21}" }],
 * };
 * ```
 */
export type ToolRound = {
  /** What the adapter gave as the `turn` of the model, as it was. */
  turn: unknown;
  /** One for each call, in the same order. */
  results: { id: string; name: string; text: string }[];
};
