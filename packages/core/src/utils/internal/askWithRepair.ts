import type { Inquiry } from "src/types/internal/Inquiry";
import type { Outcome } from "src/types/internal/Outcome";
import type { Trouble } from "src/types/internal/Trouble";
import type { Turn } from "src/types/internal/Turn";
import type { PlainPart } from "src/types/PlainPart";
import { attempt } from "src/utils/internal/attempt";
import { priceWorst } from "src/utils/internal/priceWorst";
import { toRepair } from "src/utils/internal/toRepair";

/** Asks one model, and shows it its own mistakes as often as the prompt allows. */
export const askWithRepair = async (
  inquiry: Inquiry,
  { id, ...turn }: Omit<Turn, "worst">,
): Promise<Exclude<Outcome, { status: "invalid" }> | Trouble> => {
  const { prompt, repair, shape, tools } = inquiry.prepared;
  const { price } = turn.model;
  const { json } = shape;
  const { maxTokens } = prompt;

  const askAgain = async (
    left: number,
    more: PlainPart[],
  ): Promise<Outcome> => {
    const say = [...turn.say, ...more];
    const worst = priceWorst({ price, say, json, maxTokens, tools });

    const outcome = await attempt(inquiry, {
      ...turn,
      id: `${id}:${inquiry.tally.next()}`,
      say,
      worst,
    });

    if (outcome.status !== "invalid" || left === 0) {
      return outcome;
    }

    const repaired = await askAgain(left - 1, toRepair(outcome));

    // There was no second try, so the first one is what there is.
    if (repaired.status === "too expensive" || repaired.status === "running") {
      return outcome;
    }

    return repaired;
  };

  const outcome = await askAgain(repair, []);

  if (outcome.status !== "invalid") {
    return outcome;
  }

  // Only the model itself sees again what it said. An answer that is wrong goes into logs.
  return { status: outcome.status, issues: outcome.issues };
};
