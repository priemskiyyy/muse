import type { JsonSchema } from "src/types/JsonSchema";
import { followRef } from "src/utils/internal/followRef";
import { isFields } from "src/utils/internal/isFields";
import { pickInside } from "src/utils/internal/pickInside";

/** A text may still grow. The schema looks at it once more when it is whole. */
const canBecome = (value: unknown, whole: unknown) => {
  if (typeof value === "string" && typeof whole === "string") {
    return whole.startsWith(value);
  }

  return value === whole;
};

const isOf = (value: unknown, type: unknown) => {
  const types: unknown[] = Array.isArray(type) ? type : [type];

  return (
    type === undefined ||
    types.includes(typeof value) ||
    (typeof value === "number" && types.includes("integer"))
  );
};

/** Whether a value was written for this one of several schemas. Every `null` fits, because it may say that something is missing. */
export const fits = (
  value: unknown,
  json: unknown,
  root: JsonSchema,
): boolean => {
  const schema = followRef(json, root);

  if (value === null) {
    return true;
  }

  if (!isFields(schema)) {
    return false;
  }

  const { anyOf, const: only, enum: values, type } = schema;

  if (Array.isArray(anyOf)) {
    return anyOf.some((one: unknown) => fits(value, one, root));
  }

  if (Array.isArray(value)) {
    return value.every((item: unknown, at) =>
      fits(item, pickInside(schema, at), root),
    );
  }

  if (isFields(value)) {
    return Object.entries(value).every(([name, field]) =>
      fits(field, pickInside(schema, name), root),
    );
  }

  if (only !== undefined) {
    return canBecome(value, only);
  }

  if (Array.isArray(values)) {
    return values.some((whole: unknown) => canBecome(value, whole));
  }

  return isOf(value, type);
};
