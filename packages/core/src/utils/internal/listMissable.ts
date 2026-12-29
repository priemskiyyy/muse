import type { JsonSchema } from "src/types/JsonSchema";
import { isFields } from "src/utils/internal/isFields";
import { takesNull } from "src/utils/internal/takesNull";

/** The fields that may be missing, and that cannot be `null`. */
export const listMissable = ({ properties, required }: JsonSchema) => {
  if (!isFields(properties)) {
    return [];
  }

  const needed: unknown[] = Array.isArray(required) ? required : [];

  return Object.keys(properties).filter(
    (name) => !needed.includes(name) && !takesNull(properties[name]),
  );
};
