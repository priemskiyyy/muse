import { isFields } from "src/utils/internal/isFields";

/** Lets every `$ref` to the root of a schema point to where that schema lies now. */
export const pointInside = (json: unknown, place: string): unknown => {
  if (Array.isArray(json)) {
    return json.map((one: unknown) => pointInside(one, place));
  }

  if (!isFields(json)) {
    return json;
  }

  return Object.fromEntries(
    Object.entries(json).map(([key, one]) => {
      if (key === "$ref" && one === "#") {
        return [key, place];
      }

      return [key, pointInside(one, place)];
    }),
  );
};
