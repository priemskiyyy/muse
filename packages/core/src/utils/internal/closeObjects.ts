import type { JsonSchema } from "src/types/JsonSchema";
import { isFields } from "src/utils/internal/isFields";
import { mapSchemas } from "src/utils/internal/mapSchemas";

/** The parts of an `allOf` are one object together, so each of them would shut the others out. */
const hasParts = (json: unknown): boolean => {
  if (Array.isArray(json)) {
    return json.some(hasParts);
  }

  if (!isFields(json)) {
    return false;
  }

  const { allOf } = json;

  return (
    (Array.isArray(allOf) && allOf.length > 1) ||
    Object.values(json).some(hasParts)
  );
};

/** Says of every object that it has no other fields. OpenAI refuses a schema without that before it asks the model, and Zod says it only about what comes out. */
export const closeObjects = (json: JsonSchema) => {
  if (hasParts(json)) {
    return json;
  }

  return mapSchemas(json, (schema) => {
    if (!isFields(schema["properties"]) || "additionalProperties" in schema) {
      return schema;
    }

    return { ...schema, additionalProperties: false };
  });
};
