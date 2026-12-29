import type { DescribedSchema } from "src/types/DescribedSchema";
import type { Shape } from "src/types/internal/Shape";
import type { JsonSchema } from "src/types/JsonSchema";
import { closeObjects } from "src/utils/internal/closeObjects";
import { dropMissing } from "src/utils/internal/dropMissing";
import { isFields } from "src/utils/internal/isFields";
import { loosenUnions } from "src/utils/internal/loosenUnions";
import { pointInside } from "src/utils/internal/pointInside";
import { requireFields } from "src/utils/internal/requireFields";
import { WRAP_FIELD } from "src/utils/internal/WRAP_FIELD";
import { WRAPPED } from "src/utils/internal/WRAPPED";

/**
 * How an answer has to look. A model answers with an object, so whatever is none, such as one word of three, goes into one and comes out again.
 */
export const createShape = (schema: DescribedSchema): Shape => {
  const { $schema: _, ...said } = schema["~standard"].jsonSchema.input({
    target: "draft-07",
  });

  const own = loosenUnions(closeObjects(said));

  const drop = (value: unknown) => dropMissing(value, own, own);
  const full = requireFields(own);

  if (own["type"] === "object") {
    return { json: full, unwrap: drop };
  }

  // A `$ref` begins at the root, so what it points to has to stay there.
  const { definitions, $defs, ...value } = full;
  const place = `#/properties/${WRAP_FIELD}`;

  const json: JsonSchema = {
    type: "object",
    properties: {
      [WRAP_FIELD]: pointInside(value, place),
    },
    required: [WRAP_FIELD],
    additionalProperties: false,
    ...(definitions === undefined
      ? {}
      : { definitions: pointInside(definitions, place) }),
    ...($defs === undefined ? {} : { $defs: pointInside($defs, place) }),
  };

  WRAPPED.add(json);

  return {
    json,
    unwrap: (said) => {
      if (!isFields(said)) {
        return undefined;
      }

      return drop(said[WRAP_FIELD]);
    },
  };
};
