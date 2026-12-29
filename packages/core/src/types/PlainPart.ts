/**
 * A part of a question as a model gets it. Text of somebody else is marked in it already, so an adapter cannot forget that.
 *
 * @example
 * ```ts
 * const toText = (part: PlainPart) => (part.type === "text" ? part.text : part.url);
 * ```
 */
export type PlainPart =
  { type: "text"; text: string } | { type: "image"; url: string };
