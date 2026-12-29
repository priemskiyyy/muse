import type { Inquiry } from "src/types/internal/Inquiry";
import type { PaymentName } from "src/types/internal/PaymentName";
import type { Prepared } from "src/types/internal/Prepared";
import type { Settled } from "src/types/internal/Settled";
import type { Trouble } from "src/types/internal/Trouble";
import { askWithRepair } from "src/utils/internal/askWithRepair";
import { createId } from "src/utils/internal/createId";
import { Toolkit } from "src/utils/internal/Toolkit";
import { toPlainParts } from "src/utils/internal/toPlainParts";

/** Asks one model after the other, until there is a good answer or a reason to stop. */
export const askPrompt = async (inquiry: Inquiry): Promise<Settled> => {
  const { input, prepared, tally } = inquiry;
  const { next } = prepared;
  const { tools } = prepared;

  const say = toPlainParts(prepared.prompt.write(input), {
    hasTools: tools !== null,
  });

  const kit = tools === null ? null : new Toolkit(tools);
  const id: PaymentName = `${prepared.name}:${createId()}`;

  const settle = (answer: Trouble | { status: "stopped" }): Settled => ({
    answer: { ...answer, ...tally.bill() },
    raw: null,
  });

  const askFrom = async (
    [{ model, name }, second, ...others]: Prepared["models"],
    before: Trouble | null,
  ): Promise<Settled> => {
    const turn = { id, name, model, say, kit };
    const outcome = await askWithRepair(inquiry, turn);

    if (outcome.status === "done") {
      const { data, raw } = outcome;

      return {
        answer: { status: "done", data, model: name, ...tally.bill() },
        raw: { value: raw },
      };
    }

    if (outcome.status === "stopped") {
      return settle(outcome);
    }

    // Somebody else has the question by now. What was paid before that must not get lost.
    if (outcome.status === "running" && before !== null && tally.isAsked()) {
      return settle(before);
    }

    if (outcome.status === "running") {
      return { answer: outcome, raw: null };
    }

    const isPassedOver = outcome.status === "too expensive";
    // A model that nobody could pay says less than one that was asked.
    const trouble = isPassedOver ? (before ?? outcome) : outcome;

    if (
      second !== undefined &&
      (isPassedOver || next.includes(outcome.status))
    ) {
      return askFrom([second, ...others], trouble);
    }

    return settle(trouble);
  };

  return askFrom(prepared.models, null);
};
