import { MuseError } from "@priemskiyyy/muse";
import type { AnyTextAdapter } from "@tanstack/ai";
import type { ModelOptions } from "src/types/ModelOptions";
import type { TanstackOptions } from "src/types/TanstackOptions";
import { LIMITS } from "src/utils/LIMITS";
import { readField } from "src/utils/readField";

const readKey = (adapter: AnyTextAdapter) => {
  const key = readField(adapter, "maxTokensKey");

  if (typeof key === "string") {
    return key;
  }

  return null;
};

/** How this adapter hears that its model may not write more. Without that, nobody can say what a question may cost. */
export const findLimit = ({
  adapter,
  limit,
}: TanstackOptions): ((tokens: number) => ModelOptions) => {
  if (limit !== undefined) {
    return limit;
  }

  // The one for every provider that speaks like OpenAI says it itself, because it has the name that somebody gave it.
  const key = readKey(adapter);

  if (key !== null) {
    return (tokens) => ({ [key]: tokens });
  }

  const known = LIMITS[adapter.name];

  if (known === undefined) {
    throw new MuseError(
      "bad model",
      `Muse does not know how "${adapter.name}" limits what a model writes. Say it with \`limit: (tokens) => ({ max_tokens: tokens })\`, with the name that this provider has for it.`,
    );
  }

  return known;
};
