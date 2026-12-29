import type { JsonSchema } from "src/types/JsonSchema";
import { isFields } from "src/utils/internal/isFields";

/** The schema of one item of a list, or of one field of an object. */
export const pickInside = (
  { additionalProperties, items, properties }: JsonSchema,
  at: number | string,
): unknown => {
  if (typeof at === "number") {
    // A tuple has one for each place.
    if (Array.isArray(items)) {
      return items[at];
    }

    return items;
  }

  if (isFields(properties) && Object.hasOwn(properties, at)) {
    return properties[at];
  }

  return additionalProperties;
};
