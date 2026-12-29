import type { Budget } from "src/types/Budget";

type Ask = Parameters<Budget["spend"]>[0];

type Paid<Value> = { status: "done"; value: Value } | { status: "not enough" };

type Done<Value> = { used: number; isGood: boolean; value: Value };

/** Every budget holds its money, one after the other. Then the work runs once, and all of them pay for it. */
export const spendAll = async <Value>(
  [budget, ...others]: Budget[],
  ask: Ask,
  work: () => Promise<Done<Value>>,
): Promise<Paid<Value>> => {
  if (budget === undefined) {
    const { value } = await work();

    return { status: "done", value };
  }

  const paid = await budget.spend(ask, async () => {
    let bill = { used: 0, isGood: false };

    const value = await spendAll(others, ask, async () => {
      // Nobody knows before it is over, so it is the worst until then.
      bill = { used: ask.most, isGood: false };

      const done = await work();

      bill = done;

      return done;
    }).catch((error: unknown): { status: "broken"; error: unknown } => {
      // Another one broke, or the work. This one is there and pays what it has to, and nobody gets an answer for it.
      bill = { ...bill, isGood: false };

      return { status: "broken", error };
    });

    return { ...bill, value };
  });

  if (paid.status === "not enough") {
    return paid;
  }

  if (paid.value.status === "broken") {
    throw paid.value.error;
  }

  return paid.value;
};
