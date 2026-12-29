import { sleep } from "src/mock/internal/sleep";
import { findBrokenLaws } from "src/testing/findBrokenLaws.fixture";
import { testBudget } from "src/testing/testBudget";
import type { Budget } from "src/types/Budget";
import { createBudget } from "src/utils/createBudget";
import { MICRO } from "src/utils/internal/MICRO";
import { expect, test } from "vitest";

testBudget({ name: "memory", test, create: createBudget });

/** Mistakes that somebody makes who writes a budget. */
const MISTAKES: [string, (of: { usd: number }) => Budget, RegExp][] = [
  [
    "everything is free",
    () => ({
      spend: async (_, work) => ({
        status: "done",
        value: (await work()).value,
      }),
    }),
    /not one more/,
  ],
  [
    "nothing is ever there",
    () => ({ spend: async () => ({ status: "not enough" }) }),
    /the work runs once/,
  ],
  [
    "the worst price is what counts",
    (of) => {
      const budget = createBudget(of);

      return {
        spend: (ask, work) =>
          budget.spend(ask, async () => ({
            ...(await work()),
            used: ask.most,
          })),
      };
    },
    /pays the real one/,
  ],
  [
    "the money is counted only after the work",
    ({ usd }) => {
      let left = usd * MICRO;

      return {
        spend: async ({ most }, work) => {
          if (most > left) {
            return { status: "not enough" };
          }

          const { used, value } = await work();

          left -= used;

          return { status: "done", value };
        },
      };
    },
    /twenty at once/,
  ],
  [
    "nobody pays more than the worst price",
    (of) => {
      const budget = createBudget(of);

      return {
        spend: (ask, work) =>
          budget.spend(ask, async () => {
            const done = await work();

            return { ...done, used: Math.min(done.used, ask.most) };
          }),
      };
    },
    /what cost more/,
  ],
  [
    "a wrong answer is free",
    (of) => {
      const budget = createBudget(of);

      return {
        spend: (ask, work) =>
          budget.spend(ask, async () => {
            const done = await work();

            return { ...done, used: done.isGood ? done.used : 0 };
          }),
      };
    },
    /a wrong answer/,
  ],
  [
    "whoever throws pays nothing",
    (of) => {
      const budget = createBudget(of);

      return {
        spend: async (ask, work) => {
          const run = work();

          await budget.spend(ask, async () => {
            const [end] = await Promise.allSettled([run]);

            return {
              used: end.status === "fulfilled" ? end.value.used : 0,
              isGood: true,
              value: null,
            };
          });

          return { status: "done", value: (await run).value };
        },
      };
    },
    /whoever throws/,
  ],
  [
    "whoever has left is asked for",
    (of) => {
      const budget = createBudget(of);

      return {
        spend: ({ id, most }, work) => budget.spend({ id, most }, work),
      };
    },
    /whoever leaves the line/,
  ],
  [
    "the work runs before anybody looks at the money",
    (of) => {
      const budget = createBudget(of);

      return {
        spend: async (ask, work) => {
          const done = await work();

          return budget.spend(ask, async () => done);
        },
      };
    },
    /without the money/,
  ],
  [
    "the money is free for a moment before it is paid",
    ({ usd }) => {
      let left = usd * MICRO;

      return {
        spend: async ({ most }, work) => {
          if (most > left) {
            return { status: "not enough" };
          }

          left -= most;

          const { used, value } = await work();

          left += most;
          await sleep(1);
          left -= used;

          return { status: "done", value };
        },
      };
    },
    /not even for a moment/,
  ],
  [
    "whoever has left still holds the money",
    (of) => {
      const budget = createBudget(of);

      return {
        spend: async (ask, work) => {
          const { signal, ...rest } = ask;
          const spent = await budget.spend(ask, work);

          if (spent.status === "not enough" && signal?.aborted === true) {
            // Nobody waits for it.
            budget.spend(rest, () => new Promise(() => {})).catch(() => null);
          }

          return spent;
        },
      };
    },
    /whoever leaves the line/,
  ],
];

test.concurrent.each(MISTAKES)(
  "it finds a budget where %s",
  async (_, create, law) => {
    const broken = await findBrokenLaws((test) =>
      testBudget({ name: "bad", test, create }),
    );

    expect(broken).toContainEqual(expect.stringMatching(law));
  },
);
