import { toUnavailable } from "@priemskiyyy/muse";
import type { Cost, Price, Said } from "@priemskiyyy/muse";
import type { Response } from "effect/ai";
import { toCost } from "src/utils/internal/toCost";

type Read = (ended: { value: unknown; cost: Cost }) => Said;

/** `undefined` is for a text that is no JSON, which nothing in JSON is. */
const read: Read = ({ cost, value }) => {
  if (value === undefined) {
    return { status: "garbled", cost };
  }

  return { status: "said", value, cost };
};

/** What the model means with it. Another reason does not compile before it is in here. */
const MEANINGS: { [Reason in Response.FinishReason]: Read } = {
  stop: read,
  // Nobody gave it a tool. Whether there is an answer says the answer.
  "tool-calls": read,
  pause: read,
  other: read,
  unknown: read,
  "content-filter": ({ cost }) => ({ status: "refused", cost }),
  length: ({ cost }) => ({ status: "cut off", cost }),
  // No cost, even when the provider had begun to count: that would be too little.
  error: () => toUnavailable({ status: 500, code: "error" }),
};

/** Looks at the reason first. An answer that was cut off is broken JSON, too, and that is not why. */
export const readEnding = (
  { reason, usage }: Response.FinishPartEncoded,
  { price, value }: { price: Price | null; value: unknown },
): Said => MEANINGS[reason]({ value, cost: toCost(price, usage) });
