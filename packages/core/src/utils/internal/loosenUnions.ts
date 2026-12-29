import type { JsonSchema } from "src/types/JsonSchema";
import { mapSchemas } from "src/utils/internal/mapSchemas";

/** Zod says `oneOf` for a discriminated union, and OpenAI refuses that word before it asks the model. `anyOf` is as good: the schema itself looks at every answer. */
export const loosenUnions = (json: JsonSchema) =>
  mapSchemas(json, (schema) => {
    const { oneOf, ...rest } = schema;

    if (oneOf === undefined || "anyOf" in schema) {
      return schema;
    }

    return { ...rest, anyOf: oneOf };
  });
