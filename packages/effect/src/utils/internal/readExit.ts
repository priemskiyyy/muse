import { toUnavailable } from "@priemskiyyy/muse";
import type { Price, Said } from "@priemskiyyy/muse";
import { Exit, Option } from "effect";
import type { AiError, Response } from "effect/ai";
import { readEnding } from "src/utils/internal/readEnding";
import { readReason } from "src/utils/internal/readReason";
import { readValue } from "src/utils/internal/readValue";

/** What the model did. Whatever the provider has said counts more than the error that Effect AI made of it. */
export const readExit = (
  exit: Exit.Exit<{ value: unknown }, AiError.AiError>,
  { parts, price }: { parts: Response.PartEncoded[]; price: Price | null },
): Said => {
  const value = Exit.isSuccess(exit) ? exit.value.value : readValue(parts);
  const finish = parts.find((part) => part.type === "finish");

  if (finish !== undefined) {
    return readEnding(finish, { price, value });
  }

  if (Exit.isSuccess(exit)) {
    return { status: "said", value, cost: { usd: null, tokens: null } };
  }

  return Option.match(Exit.findErrorOption(exit), {
    // A client with a mistake in it. It may have asked before that.
    onNone: () => toUnavailable({ status: 500, code: "defect" }),
    onSome: ({ reason }) => readReason(reason),
  });
};
