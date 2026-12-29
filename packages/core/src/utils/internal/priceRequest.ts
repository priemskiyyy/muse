import type { Priced } from "src/types/internal/Priced";
import type { ToolRound } from "src/types/ToolRound";
import { countBytes } from "src/utils/internal/countBytes";
import { MICRO } from "src/utils/internal/MICRO";
import { toMicro } from "src/utils/internal/toMicro";

/** What an SDK and a provider write around a question, such as "Answer with JSON". */
const AROUND = 500;

/** What stands around one result of a tool: its name, its id, and the mark that it is data. */
const AROUND_RESULT = 300;

/**
 * What one request may cost at most, in whole millionths of a dollar, or `null` when nobody knows. The model reads again what it wrote in the rounds before, and what the tools gave.
 */
export const priceRequest = (
  { json, maxTokens, price, say, tools }: Priced,
  rounds: Pick<ToolRound, "results">[],
) => {
  if (price === null) {
    return null;
  }

  const pictures = say.filter(({ type }) => type === "image").length;

  if (pictures > 0 && price.image === undefined) {
    return null;
  }

  const texts = say.flatMap((part) => {
    if (part.type !== "text") {
      return [];
    }

    return [part.text];
  });

  // What an answer and what a call have to look like is a part of the question, too.
  const outlines = [json, ...(tools?.list ?? [])].map((one) =>
    JSON.stringify(one),
  );

  const results = rounds.flatMap((round) => round.results);

  const read =
    AROUND +
    [...texts, ...outlines].reduce((sum, text) => sum + countBytes(text), 0) +
    results.reduce((sum, { text }) => sum + countBytes(text), 0) +
    results.length * AROUND_RESULT +
    rounds.length * maxTokens;

  return toMicro(
    (read *
      Math.max(price.in, price.cache?.read ?? 0, price.cache?.write ?? 0) +
      maxTokens * price.out) /
      MICRO +
      pictures * (price.image ?? 0),
  );
};
