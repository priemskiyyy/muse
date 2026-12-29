import type { PaymentName } from "src/types/internal/PaymentName";

/**
 * Where the money comes from. It holds `most` before the work, and pays `used` after it. Both are whole millionths of a dollar.
 *
 * The work may never run twice. When it throws, whoever was asked may have sent a bill, so all of `most` counts as used.
 *
 * @example
 * ```ts
 * const free: Budget = {
 *   spend: async (_, work) => ({ status: "done", value: (await work()).value }),
 * };
 * ```
 */
export type Budget = {
  spend: <Value>(
    ask: {
      /** Another one for every attempt, also after a restart of the server: the prompt, a name that nobody else has, and a number, as in `fact:9f2c…:0`. */
      id: PaymentName;
      most: number;
      /** Whoever waits for money may leave. */
      signal?: AbortSignal;
    },
    work: () => Promise<{
      used: number;
      /** Whether somebody can use the answer. You pay for the others, too, and a customer of yours does not have to. */
      isGood: boolean;
      value: Value;
    }>,
  ) => Promise<{ status: "done"; value: Value } | { status: "not enough" }>;
};
