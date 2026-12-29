import { toUnavailable } from "@priemskiyyy/muse";
import type { Cost, Price, Said } from "@priemskiyyy/muse";
import type { FinishReason } from "ai";
import type { Ending } from "src/types/Ending";
import { readError } from "src/utils/readError";
import { toCost } from "src/utils/toCost";

type Ended = Extract<Ending, { status: "ended" }> & { cost: Cost };

type Read = (ended: Ended) => Said;

const read: Read = ({ answer, cost, looks }) => {
  if (looks !== null) {
    return { status: "called", ...looks, cost };
  }

  if (answer === null) {
    return { status: "garbled", cost };
  }

  return { status: "said", value: answer.value, cost };
};

// Neither of these two has a cost, even when the provider had begun to count: that would be too little.
const lose: Read = ({ finish }) =>
  toUnavailable({ status: null, code: finish });

/** Claude wrote to the end and it never fitted the schema. That is billed and counted, and it may go well the next time. */
const MISFIT = "schema_enforcement_failed";

const fail: Read = ({ cost, finish, raw }) => {
  if (raw === MISFIT) {
    return { status: "garbled", cost };
  }

  return toUnavailable({ status: 500, code: finish });
};

/** A stream that just ends gives `other`, too, but then nobody has said what was used. */
const readOther: Read = (ended) => {
  const { answer, cost, looks } = ended;

  if (answer === null && looks === null && cost.tokens === null) {
    return lose(ended);
  }

  return read(ended);
};

/** What the model means with it. Another reason does not compile before it is in here. */
const MEANINGS: { [Reason in FinishReason]: Read } = {
  stop: read,
  // Some providers say `stop` for that, so the reason says nothing about it.
  "tool-calls": read,
  other: readOther,
  "content-filter": ({ cost }) => ({ status: "refused", cost }),
  length: ({ cost }) => ({ status: "cut off", cost }),
  error: fail,
  interrupted: lose,
};

/** Looks at the reason first. An answer that was cut off is broken JSON, too, and that is not why. */
export const readEnding = (ending: Ending, price: Price | null): Said => {
  if (ending.status === "failed") {
    return readError(ending.error, ending);
  }

  const cost = toCost(price, ending.usage);

  return MEANINGS[ending.finish]({ ...ending, cost });
};
