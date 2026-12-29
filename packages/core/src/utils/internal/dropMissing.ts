import type { JsonSchema } from "src/types/JsonSchema";
import { fits } from "src/utils/internal/fits";
import { followRef } from "src/utils/internal/followRef";
import { isFields } from "src/utils/internal/isFields";
import { listMissable } from "src/utils/internal/listMissable";
import { pickInside } from "src/utils/internal/pickInside";

/** Takes every `null` out that only says that a field is missing. A `null` that the schema itself allows stays. */
export const dropMissing = (
  value: unknown,
  json: unknown,
  root: JsonSchema,
): unknown => {
  const schema = followRef(json, root);

  if (!isFields(schema)) {
    return value;
  }

  const { anyOf } = schema;

  if (Array.isArray(anyOf)) {
    const variant: unknown = anyOf.find((one: unknown) =>
      fits(value, one, root),
    );

    return dropMissing(value, variant, root);
  }

  if (Array.isArray(value)) {
    return value.map((item: unknown, at) =>
      dropMissing(item, pickInside(schema, at), root),
    );
  }

  if (!isFields(value)) {
    return value;
  }

  const missable = listMissable(schema);

  return Object.fromEntries(
    Object.entries(value).flatMap(([name, field]) => {
      if (field === null && missable.includes(name)) {
        return [];
      }

      return [[name, dropMissing(field, pickInside(schema, name), root)]];
    }),
  );
};
