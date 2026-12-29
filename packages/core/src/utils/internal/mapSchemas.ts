import type { JsonSchema } from "src/types/JsonSchema";
import { isFields } from "src/utils/internal/isFields";

/** Where a schema stands, or a list of them. */
const NESTED = ["anyOf", "oneOf", "items", "additionalProperties"];
/** Where a schema stands under each name. */
const NAMED = ["properties", "definitions", "$defs"];

const mapFields = (
  fields: JsonSchema,
  turn: (value: unknown, key: string) => unknown,
): JsonSchema =>
  Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, turn(value, key)]),
  );

/** Changes a schema and every one inside of it, the inner ones first. */
export const mapSchemas = (
  json: JsonSchema,
  turn: (schema: JsonSchema) => JsonSchema,
): JsonSchema => {
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(walk);
    }

    if (!isFields(value)) {
      return value;
    }

    return mapSchemas(value, turn);
  };

  return turn(
    mapFields(json, (value, key) => {
      if (NESTED.includes(key)) {
        return walk(value);
      }

      if (NAMED.includes(key) && isFields(value)) {
        return mapFields(value, walk);
      }

      // A `default` or an `enum` is data, and only looks like a schema.
      return value;
    }),
  );
};
