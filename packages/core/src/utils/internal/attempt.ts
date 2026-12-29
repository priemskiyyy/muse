import type { Asked } from "src/types/internal/Asked";
import type { Inquiry } from "src/types/internal/Inquiry";
import type { Outcome } from "src/types/internal/Outcome";
import type { Turn } from "src/types/internal/Turn";
import type { TooExpensive } from "src/types/TooExpensive";
import { askInTurn } from "src/utils/internal/askInTurn";
import { createFree } from "src/utils/internal/createFree";
import { isOver } from "src/utils/internal/isOver";
import { spend } from "src/utils/internal/spend";
import type { Tally } from "src/utils/internal/Tally";
import { toAttempt } from "src/utils/internal/toAttempt";

const passOver = (
  tally: Tally,
  { name }: Turn,
  because: TooExpensive,
): Outcome => {
  const status = "too expensive";

  tally.add({ model: name, status, because, cost: createFree(), took: 0 }, 0);

  return { status, because };
};

const refuse = ({ budget, tally }: Inquiry, { worst }: Turn) => {
  if (budget !== null && worst === null) {
    return "no price";
  }

  return tally.refuse(worst);
};

const writeDown = (
  { signal, tally }: Inquiry,
  { name }: Turn,
  value: Asked,
): Outcome | { status: "failed"; error: unknown } => {
  if (value.status === "stopped" || value.status === "running") {
    return value;
  }

  if (value.status === "not asked") {
    return { status: "failed", error: value.error };
  }

  const { cost, took, used, uses } = value;

  const tools = uses.length === 0 ? {} : { tools: uses };
  const seen = { model: name, took, ...tools };

  // It may have answered at the last moment. Whoever left does not want to know, and pays for it.
  if (isOver(signal)) {
    tally.add({ ...seen, status: "stopped", cost }, used);

    return { status: "stopped" };
  }

  if (value.status === "failed") {
    const { error, status } = value;

    tally.add({ ...seen, status, cost }, used);

    return { status, error };
  }

  const { heard, outcome } = value;
  const isGood = outcome.status === "done";

  tally.add(toAttempt(heard, { isGood, ...seen }), used);

  return outcome;
};

/** One attempt of one model: looks whether it can be paid, holds the money, asks, judges what came back, and pays. */
export const attempt = async (
  inquiry: Inquiry,
  turn: Turn,
): Promise<Outcome> => {
  const { budget, signal, tally } = inquiry;
  const { id, worst } = turn;

  if (isOver(signal)) {
    return { status: "stopped" };
  }

  const refusal = refuse(inquiry, turn);

  if (refusal !== null) {
    return passOver(tally, turn, refusal);
  }

  const paid = await spend(budget, { id, most: worst, signal }, () =>
    askInTurn(inquiry, turn),
  );

  if (paid.status === "not enough" && isOver(signal)) {
    return { status: "stopped" };
  }

  if (paid.status === "not enough") {
    return passOver(tally, turn, "budget");
  }

  const outcome = writeDown(inquiry, turn, paid.value);

  // It is trouble that only the app knows: its budget, its store, its tool or its check. So the app gets it as it is, once the line is written.
  if (paid.status === "broken") {
    throw paid.error;
  }

  if (outcome.status === "failed") {
    throw outcome.error;
  }

  return outcome;
};
