import type { JsonSchema } from "src/types/JsonSchema";
import { isFields } from "src/utils/internal/isFields";
import { listMissable } from "src/utils/internal/listMissable";
import { mapSchemas } from "src/utils/internal/mapSchemas";

/** OpenAI refuses a schema with a field that may be missing. So every field has to be there, and may be `null` where it may be missing. `dropMissing` takes it out again. */
export const requireFields = (json: JsonSchema) =>
  mapSchemas(json, (schema) => {
    // OpenAI does not want the word either, and the schema puts its default there itself.
    const { default: _, ...rest } = schema;
    const { properties } = rest;

    if (!isFields(properties)) {
      return rest;
    }

    const missable = listMissable(schema);

    return {
      ...rest,
      properties: Object.fromEntries(
        Object.entries(properties).map(([name, field]) => {
          if (!missable.includes(name)) {
            return [name, field];
          }

          return [name, { anyOf: [field, { type: "null" }] }];
        }),
      ),
      required: Object.keys(properties),
    };
  });
