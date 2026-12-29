import type { Budget } from "src/types/Budget";
import type { PaymentName } from "src/types/internal/PaymentName";
import { onAbort } from "src/utils/internal/onAbort";

type Spent<Value> =
  | { status: "done"; value: Value }
  | { status: "not enough" }
  /** The budget broke, and somebody has worked for this value. That is on the bill, and nobody may have the value. */
  | { status: "broken"; error: unknown; value: Value };

export const spend = async <Value>(
  budget: Budget | null,
  ask: {
    id: PaymentName;
    most: number | null;
    signal: AbortSignal | undefined;
  },
  work: () => Promise<{ used: number; isGood: boolean; value: Value }>,
): Promise<Spent<Value>> => {
  const { id, most, signal } = ask;

  if (budget === null || most === null) {
    return { status: "done", value: (await work()).value };
  }

  return new Promise((resolve, reject) => {
    let begun: ReturnType<typeof work> | null = null;

    // A budget may live far away and think for long. Whoever leaves before the work begins does not wait for it, and the work finds out that nobody is there.
    const forget = onAbort(signal, () => {
      if (begun === null) {
        resolve({ status: "not enough" });
      }
    });

    budget
      .spend({ id, most, ...(signal === undefined ? {} : { signal }) }, () => {
        begun = work();

        return begun;
      })
      .finally(forget)
      .then(resolve, (error: unknown) => {
        if (begun === null) {
          reject(error);
        } else {
          begun.then(
            ({ value }) => resolve({ status: "broken", error, value }),
            reject,
          );
        }
      });
  });
};
