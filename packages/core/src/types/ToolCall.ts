/**
 * What a model wants to look up. `input` is what it wrote, and nobody has checked it yet.
 *
 * @example
 * ```ts
 * const call: ToolCall = { id: "call-1", name: "weather", input: { city: "Berlin" } };
 * ```
 */
export type ToolCall = {
  /** How the provider knows which result belongs to it. */
  id: string;
  name: string;
  input: unknown;
};
