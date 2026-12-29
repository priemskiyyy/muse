import type { Response } from "effect/ai";

/** The answer as the model wrote it, or `undefined` when that is no JSON. */
export const readValue = (parts: Response.PartEncoded[]): unknown => {
  const text = parts.flatMap((part) => {
    if (part.type !== "text") {
      return [];
    }

    return [part.text];
  });

  try {
    const value: unknown = JSON.parse(text.join(""));

    return value;
  } catch {
    return undefined;
  }
};
