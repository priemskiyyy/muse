import type { JsonSchema } from "src/types/JsonSchema";
import { WRAP_FIELD } from "src/utils/internal/WRAP_FIELD";
import { WRAPPED } from "src/utils/internal/WRAPPED";

/** Puts an answer into an object where Muse has asked for one, as a real model does. */
export const wrap = (value: unknown, json: JsonSchema) => {
  if (!WRAPPED.has(json)) {
    return value;
  }

  return { [WRAP_FIELD]: value };
};
