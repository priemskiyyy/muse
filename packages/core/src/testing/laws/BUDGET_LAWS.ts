import { sleep } from "src/mock/internal/sleep";
import { insist } from "src/testing/internal/insist";
import type { Budget } from "src/types/Budget";
import type { PaymentName } from "src/types/internal/PaymentName";
import { createId } from "src/utils/internal/createId";

/** Makes a budget with this many millionths of a dollar in it. */
type Create = (micro: number) => Promise<Budget>;

/** As Muse makes them. */
const createName = (): PaymentName => `law:${createId()}:0`;

const use = (budget: Budget, most: number, used = most) =>
  budget.spend({ id: createName(), most }, async () => ({
    used,
    isGood: true,
    value: null,
  }));

export const BUDGET_LAWS: {
  [name: string]: (create: Create) => Promise<void>;
} = {
  "the work runs once, and its value comes back": async (create) => {
    const budget = await create(1_000);
    let turns = 0;

    const spent = await budget.spend(
      { id: createName(), most: 10 },
      async () => {
        turns += 1;
        await sleep(1);

        return { used: 1, isGood: true, value: { title: "Moon" } };
      },
    );

    insist(turns === 1, "The work runs once.", turns);
    insist(
      spent.status === "done" && spent.value.title === "Moon",
      "What the work gives comes back.",
      spent,
    );
  },

  "it holds the worst price, and pays the real one": async (create) => {
    const budget = await create(1_000);

    for (let turn = 1; turn <= 5; turn += 1) {
      const { status } = await use(budget, 600, 100);

      insist(status === "done", `Turn ${turn} of five can be paid.`, status);
    }

    const { status } = await use(budget, 600, 100);

    insist(
      status === "not enough",
      "Then 500 are left, and 600 are too much.",
      status,
    );
  },

  "what cost more than the worst price is paid, too": async (create) => {
    const budget = await create(1_000);

    await use(budget, 100, 900);

    const { status } = await use(budget, 101);

    insist(status === "not enough", "Its 900 are gone.", status);
  },

  "a wrong answer has cost as much as a good one": async (create) => {
    const budget = await create(1_000);

    await budget.spend({ id: createName(), most: 900 }, async () => ({
      used: 900,
      isGood: false,
      value: null,
    }));

    const { status } = await use(budget, 101);

    insist(status === "not enough", "Its 900 are gone.", status);
  },

  "all of it can be spent, and not one more": async (create) => {
    const budget = await create(1_000);
    const all = await use(budget, 1_000);
    const more = await use(budget, 1);

    insist(
      all.status === "done",
      "A thousand of a thousand can be spent.",
      all,
    );
    insist(more.status === "not enough", "Nothing is left.", more);
  },

  "without the money, the work does not run": async (create) => {
    const budget = await create(10);
    let turns = 0;

    const spent = await budget.spend(
      { id: createName(), most: 11 },
      async () => {
        turns += 1;

        return { used: 0, isGood: false, value: null };
      },
    );

    insist(spent.status === "not enough" && turns === 0, "Nobody is asked.", [
      spent.status,
      turns,
    ]);
  },

  "twenty at once never have more than there is": async (create) => {
    const budget = await create(1_000);
    let open = 0;
    let paid = 0;
    let highest = 0;

    const all = await Promise.all(
      Array.from({ length: 20 }, () =>
        budget.spend({ id: createName(), most: 300 }, async () => {
          open += 300;
          highest = Math.max(highest, open + paid);
          await sleep(2);
          open -= 300;
          paid += 90;

          return { used: 90, isGood: true, value: null };
        }),
      ),
    );

    const done = all.filter(({ status }) => status === "done").length;

    insist(
      highest <= 1_000,
      "What is held and what is paid is never above the limit.",
      highest,
    );
    insist(
      done >= 3 && paid === done * 90,
      "Everybody who got the money did the work.",
      [done, paid],
    );
  },

  "what is paid is never free again, not even for a moment": async (create) => {
    const budget = await create(1_000);
    let paid = 0;

    const askSometimes = async () => {
      for (let turn = 0; turn < 8; turn += 1) {
        await budget.spend({ id: createName(), most: 100 }, async () => {
          await sleep(1);
          paid += 100;

          return { used: 100, isGood: true, value: null };
        });
        // Whoever hears a no comes back while the others still pay.
        await sleep(1);
      }
    };

    await Promise.all(Array.from({ length: 20 }, askSometimes));
    insist(paid === 1_000, "Of a thousand, a thousand is paid.", paid);
  },

  "whoever throws may have been billed, so all of it is used": async (
    create,
  ) => {
    const budget = await create(1_000);
    let thrown: unknown = null;

    try {
      await budget.spend({ id: createName(), most: 700 }, async () => {
        throw new Error("the line broke");
      });
    } catch (error) {
      thrown = error;
    }

    const { status } = await use(budget, 301);

    insist(
      thrown instanceof Error && thrown.message === "the line broke",
      "The error comes back.",
    );
    insist(status === "not enough", "Its 700 are gone.", status);
  },

  "whoever leaves the line gets an answer, and is not asked for": async (
    create,
  ) => {
    const budget = await create(1_000);
    const stop = new AbortController();
    let turns = 0;

    const first = budget.spend({ id: createName(), most: 1_000 }, async () => {
      await sleep(50);

      return { used: 0, isGood: false, value: null };
    });

    await sleep(5);

    const second = budget.spend(
      { id: createName(), most: 1_000, signal: stop.signal },
      async () => {
        turns += 1;

        return { used: 0, isGood: false, value: null };
      },
    );

    stop.abort();
    await second;

    insist(
      turns === 0,
      "The work does not run for somebody who has left.",
      turns,
    );
    await first;

    const next = await Promise.race([
      use(budget, 1_000),
      sleep(1_000).then(() => ({ status: "still waiting" })),
    ]);

    insist(
      next.status === "done",
      "Whoever has left holds no money any more.",
      next.status,
    );
  },
};
