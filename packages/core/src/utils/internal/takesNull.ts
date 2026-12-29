import type { JsonSchema } from "src/types/JsonSchema";
import { isFields } from "src/utils/internal/isFields";

const names = (said: unknown, value: unknown) =>
  said === value || (Array.isArray(said) && said.includes(value));

/** Whether a value may be `null`. A schema that does not say it at once counts as one that takes none. */
export const takesNull = (schema: unknown): boolean => {
  if (!isFields(schema)) {
    return false;
  }

  const { anyOf, const: only, enum: values, type }: JsonSchema = schema;

  if (Array.isArray(anyOf)) {
    return anyOf.some(takesNull);
  }

  return names(type, "null") || names(values, null) || only === null;
};
