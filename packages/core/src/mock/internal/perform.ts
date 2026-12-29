import { failLike } from "src/mock/internal/failLike";
import { callLike } from "src/mock/internal/callLike";
import { waitFor } from "src/mock/internal/waitFor";
import { wrap } from "src/mock/internal/wrap";
import { writeSlowly } from "src/mock/internal/writeSlowly";
import type { Cost } from "src/types/Cost";
import type { Act } from "src/types/internal/Act";
import type { Price } from "src/types/Price";
import type { Question } from "src/types/Question";
import type { Said } from "src/types/Said";
import { priceTokens } from "src/utils/priceTokens";

/** What every answer of a mock reads and writes, so that a test can add it up in its head. */
const TOKENS = { in: 100, out: 50 };

/** No answer of a model is a function, so this one writes the answer. */
const isWriter = (value: unknown): value is (question: Question) => unknown =>
  typeof value === "function";

/** Does to a question what the act says, as a real model would. */
export const perform = async (
  { after, ...act }: Act,
  question: Question,
  price: Price | null,
): Promise<Said> => {
  const { json, partial, tools } = question;

  const cost: Cost = {
    usd: priceTokens(price, TOKENS),
    tokens: { ...TOKENS },
  };

  await waitFor(after);

  if ("fail" in act) {
    return failLike(act.fail, cost);
  }

  if ("call" in act) {
    const { call: name, input } = act;
    const tool = tools?.list.find((one) => one.name === name);
    const said = tool === undefined ? input : wrap(input, tool.json);

    return callLike({ name, input: said, rounds: tools?.rounds.length }, cost);
  }

  const { say, pause } = act;
  const value = wrap(isWriter(say) ? say(question) : say, json);

  await writeSlowly(value, partial, pause);

  return { status: "said", value, cost };
};
