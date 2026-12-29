/**
 * A JSON Schema of draft 7, which is what a model is told to answer with.
 *
 * @example
 * ```ts
 * const json: JsonSchema = { type: "object", properties: { title: { type: "string" } } };
 * ```
 */
export type JsonSchema = { [key: string]: unknown };
