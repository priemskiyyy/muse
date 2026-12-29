import type { JsonSchema } from "src/types/JsonSchema";
import { isFields } from "src/utils/internal/isFields";

const find = (place: string, root: JsonSchema) =>
  place
    .split("/")
    .slice(1)
    .reduce<unknown>((from, step) => {
      if (!isFields(from)) {
        return undefined;
      }

      return from[step.replaceAll("~1", "/").replaceAll("~0", "~")];
    }, root);

/** The schema that is meant, when this one only points to another place. Zod puts that into an `allOf` where it says more about it. */
export const followRef = (schema: unknown, root: JsonSchema): unknown => {
  if (!isFields(schema)) {
    return schema;
  }

  const { $ref: place, allOf } = schema;

  if (typeof place === "string") {
    return followRef(find(place, root), root);
  }

  if (Array.isArray(allOf) && allOf.length === 1) {
    return followRef(allOf[0], root);
  }

  return schema;
};
