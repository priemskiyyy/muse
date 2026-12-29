import {
  array,
  assert,
  asyncProperty,
  constantFrom,
  integer,
  option,
  record,
} from "fast-check";
import { createWorld } from "src/laws/createWorld.fixture";
import { direct } from "src/laws/direct.fixture";
import { HONEST } from "src/laws/HONEST.fixture";
import { createMemoryCosts } from "src/mock/createMemoryCosts";
import { createMemoryStore } from "src/mock/createMemoryStore";
import { sleep } from "src/mock/internal/sleep";
import type { Budget } from "src/types/Budget";
import type { Duration } from "src/types/Duration";
import type { Failure } from "src/types/Failure";
import { createBudget } from "src/utils/createBudget";
import { MICRO } from "src/utils/internal/MICRO";
import { expect, test, vi } from "vitest";

// Everything around the models breaks, too: the store, the costs, and two budgets. People come and leave. The money still has to be right, and nobody waits for ever.

const AWAY = new Error("the database is away");

/** The worst price of the prompt `fact` with this topic, in dollars. */
const [QUOTE] = await createWorld().muse.quote.fact({ topic: "a" });
const WORST = QUOTE?.most?.usd ?? 0;

type Luck = "fine" | "slow" | "breaks before" | "breaks after";

const luck = constantFrom<Luck>(
  "fine",
  "fine",
  "fine",
  "slow",
  "breaks before",
  "breaks after",
);

const act = record({
  how: constantFrom<Failure | "good">("good", "good", ...HONEST),
  after: constantFrom<Duration>("0ms", "0ms", "1ms", "3ms"),
});

const caller = record({
  who: constantFrom("ada", "bob", "nobody"),
  purpose: option(constantFrom("a", "b"), { nil: null }),
  comesAfter: integer({ min: 0, max: 3 }),
  leavesAfter: option(integer({ min: 0, max: 5 }), { nil: null }),
});

const day = record({
  micro: integer({ min: 0, max: 10_000 }),
  luck: array(luck, { minLength: 200, maxLength: 200 }),
  writer: array(act, { minLength: 24, maxLength: 24 }),
  backup: array(act, { minLength: 24, maxLength: 24 }),
  callers: array(caller, { minLength: 1, maxLength: 10 }),
});

/** Gives every call the next piece of luck. */
const createFate = (lucks: Luck[]) => {
  const left = [...lucks];

  return async <Value>(call: () => Promise<Value>) => {
    const next = left.pop() ?? "fine";

    if (next === "breaks before") {
      throw AWAY;
    }

    if (next === "slow") {
      await sleep(2);
    }

    const value = await call();

    if (next === "breaks after") {
      throw AWAY;
    }

    return value;
  };
};

type Fate = ReturnType<typeof createFate>;

const createPurse = (micro: number, fate: Fate) => {
  const money = createBudget({ usd: micro / MICRO });

  const budget: Budget = {
    spend: (ask, work) => fate(async () => money.spend(ask, work)),
  };

  return { budget, money };
};

const createBreaking = (lucks: Luck[]) => {
  const fate = createFate(lucks);
  const store = createMemoryStore();
  const costs = createMemoryCosts();

  return {
    fate,
    store: {
      take: (ask: Parameters<typeof store.take>[0]) =>
        fate(async () => store.take(ask)),
      keep: (ask: Parameters<typeof store.keep>[0]) =>
        fate(async () => store.keep(ask)),
      drop: (ask: Parameters<typeof store.drop>[0]) =>
        fate(async () => store.drop(ask)),
    },
    costs: {
      add: (lines: Parameters<typeof costs.add>[0]) =>
        fate(async () => costs.add(lines)),
      read: costs.read,
    },
  };
};

test("whatever breaks around the models, everybody hears something, and every budget has paid for what was asked and for nothing else", async () => {
  await assert(
    asyncProperty(day, async ({ backup, callers, luck, micro, writer }) => {
      const { costs, fate, store } = createBreaking(luck);
      const app = createPurse(micro, fate);
      const ada = createPurse(5_000, fate);
      const bob = createPurse(5_000, fate);
      const world = createWorld({ budget: app.budget, costs, store });
      const { diagnostics } = world.muse;

      direct(world.writer, writer);
      direct(world.backup, backup);

      const asking = {
        ada: world.muse.budget(ada.budget),
        bob: world.muse.budget(bob.budget),
        // Twice the same is once.
        nobody: world.muse.budget(app.budget),
      };

      const ends = await Promise.allSettled(
        callers.map(async ({ comesAfter, leavesAfter, purpose, who }) => {
          const stop = new AbortController();

          await sleep(comesAfter);

          if (leavesAfter !== null) {
            setTimeout(() => stop.abort(), leavesAfter);
          }

          return asking[who].ask.fact(
            { topic: "a" },
            {
              signal: stop.signal,
              ...(purpose === null ? {} : { for: purpose }),
            },
          );
        }),
      );

      for (const end of ends) {
        // Only what the app itself has thrown comes out.
        expect(end.status === "rejected" ? end.reason : AWAY).toBe(AWAY);
      }

      const attempts = diagnostics
        .get()
        .flatMap((one) => one.attempts)
        .filter(({ status }) => status !== "too expensive");

      const questions = [...world.writer.asked, ...world.backup.asked];

      expect(attempts).toHaveLength(questions.length);

      const known = attempts.reduce(
        (sum, { cost }) => sum + (cost.usd ?? 0),
        0,
      );

      const unknown = attempts.filter(({ cost }) => cost.usd === null).length;

      expect(app.money.spent()).toBeCloseTo(known + unknown * WORST, 9);
      expect(app.money.spent()).toBeLessThanOrEqual(micro / MICRO + 1e-9);
      expect(ada.money.spent() + bob.money.spent()).toBeLessThanOrEqual(
        app.money.spent() + 1e-9,
      );

      for (const { all, money } of [
        { ...app, all: micro },
        { ...ada, all: 5_000 },
        { ...bob, all: 5_000 },
      ]) {
        // Nothing stays held for somebody who is gone, once a slow database has said its word.
        await vi.waitFor(
          () =>
            expect(money.left() + money.spent()).toBeCloseTo(all / MICRO, 9),
          { interval: 1 },
        );
      }
    }),
    { numRuns: 200 },
  );
}, 60_000);
