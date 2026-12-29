import type { JsonSchema } from "src/types/JsonSchema";

/** What a model is told to answer with, and how to get the answer out of that. */
export type Shape = {
  json: JsonSchema;
  unwrap: (said: unknown) => unknown;
};
