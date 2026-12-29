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
import { MOON } from "src/laws/MOON.fixture";
import { createMemoryStore } from "src/mock/createMemoryStore";
import { sleep } from "src/mock/internal/sleep";
import type { Duration } from "src/types/Duration";
import type { Failure } from "src/types/Failure";
import { createBudget } from "src/utils/createBudget";
import { expect, test } from "vitest";

const act = record({
  how: constantFrom<Failure | "good">("good", "good", ...HONEST),
  after: constantFrom<Duration>("0ms", "0ms", "1ms", "3ms"),
});

const caller = record({
  /** Who has the same one waits for the same answer. */
  purpose: option(constantFrom("a", "b"), { nil: null }),
  comesAfter: integer({ min: 0, max: 3 }),
  leavesAfter: option(integer({ min: 0, max: 4 }), { nil: null }),
});

const history = record({
  usd: integer({ min: 0, max: 10_000 }).map((micro) => micro / 1_000_000),
  writer: array(act, { minLength: 24, maxLength: 24 }),
  backup: array(act, { minLength: 24, maxLength: 24 }),
  callers: array(caller, { minLength: 1, maxLength: 12 }),
});

test("whatever the models and the callers do, the money is right, and everybody gets an answer", async () => {
  await assert(
    asyncProperty(history, async ({ backup, callers, usd, writer }) => {
      const store = createMemoryStore();
      const world = createWorld({ store });
      const budget = createBudget({ usd });

      direct(world.writer, writer);
      direct(world.backup, backup);

      const asking = world.muse.budget(budget);

      const answers = await Promise.all(
        callers.map(async ({ comesAfter, leavesAfter, purpose }) => {
          const stop = new AbortController();

          await sleep(comesAfter);

          if (leavesAfter !== null) {
            setTimeout(() => stop.abort(), leavesAfter);
          }

          return asking.ask.fact(
            { topic: "a" },
            {
              signal: stop.signal,
              ...(purpose === null ? {} : { for: purpose }),
            },
          );
        }),
      );

      const attempts = answers.flatMap((answer) => {
        if (answer.status === "running") {
          return [];
        }

        return answer.attempts;
      });

      const told = attempts.reduce((sum, { cost }) => sum + (cost.usd ?? 0), 0);

      const questions = [...world.writer.asked, ...world.backup.asked];

      // Law 2, also for all of them together.
      expect(budget.spent()).toBeLessThanOrEqual(usd + 1e-9);
      // Law 3: nobody is told more than what was paid, and every question is on one bill.
      expect(told).toBeLessThanOrEqual(budget.spent() + 1e-9);
      expect(
        attempts.filter(({ status }) => status !== "too expensive"),
      ).toHaveLength(questions.length);

      for (const answer of answers) {
        // Law 1.
        if (answer.status === "done") {
          expect(answer.data).toEqual(MOON);
        }

        if (answer.status === "stopped") {
          continue;
        }

        expect(answer.status).not.toBe("running");
      }

      // Law 5: a kept answer was paid once.
      for (const purpose of ["a", "b"]) {
        const bills = answers.filter(
          (answer, index) =>
            callers[index]?.purpose === purpose &&
            answer.status === "done" &&
            answer.attempts.length > 0,
        );

        expect(bills.length).toBeLessThanOrEqual(1);
      }
    }),
    { numRuns: 150 },
  );
}, 60_000);

test("nobody is asked for somebody who has left", async () => {
  await assert(
    asyncProperty(
      record({
        writer: array(act, { minLength: 24, maxLength: 24 }),
        backup: array(act, { minLength: 24, maxLength: 24 }),
        leavesAfter: integer({ min: 0, max: 6 }),
      }),
      async ({ backup, leavesAfter, writer }) => {
        const world = createWorld();
        const stop = new AbortController();
        let late = 0;

        direct(world.writer, writer);
        direct(world.backup, backup);

        for (const { model } of [world.writer, world.backup]) {
          const { ask } = model;

          model.ask = (question) => {
            late += stop.signal.aborted ? 1 : 0;

            return ask(question);
          };
        }

        // Only one of them fits into the budget at a time.
        const { ask } = world.muse.budget({ usd: 0.0015 });

        const asked = Array.from({ length: 6 }, () =>
          ask.fact({ topic: "a" }, { signal: stop.signal }),
        );

        await sleep(leavesAfter);
        stop.abort();
        await Promise.all(asked);

        expect(late).toBe(0);
      },
    ),
    { numRuns: 60 },
  );
}, 60_000);
