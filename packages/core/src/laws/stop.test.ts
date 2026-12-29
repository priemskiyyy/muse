import { createGate } from "src/laws/createGate.fixture";
import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { ONE } from "src/laws/ONE.fixture";
import { waitForQuestion } from "src/laws/waitForQuestion.fixture";
import { prompts } from "src/laws/prompts.fixture";
import { createMemoryStore } from "src/mock/createMemoryStore";
import { createMockModel } from "src/mock/createMockModel";
import type { Budget } from "src/types/Budget";
import type { Model } from "src/types/Model";
import { createBudget } from "src/utils/createBudget";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { expect, onTestFinished, test, vi } from "vitest";
import { z } from "zod";

// Law 4: after a stop no model is asked, also when the question was still waiting for the budget.

test("a stop is heard at once, and the next model is not asked", async () => {
  // No time goes by, so nothing here can wait until the model is too slow.
  vi.useFakeTimers({ toFake: ["setTimeout"] });

  onTestFinished(() => {
    vi.useRealTimers();
  });

  const { backup, muse, writer } = createWorld();
  const stop = new AbortController();

  writer.fail("silent");
  backup.say(MOON);

  const asked = muse.ask.fact({ topic: "a" }, { signal: stop.signal });

  await waitForQuestion(writer);

  stop.abort();

  // What a model did until then nobody knows.
  expect(await asked).toMatchObject({
    status: "stopped",
    cost: { usd: null },
    attempts: [{ model: "writer", status: "stopped" }],
  });
  expect(writer.asked[0]?.signal.aborted).toBe(true);
  expect(backup.asked).toEqual([]);

  expect(
    await muse.ask.fact({ topic: "a" }, { signal: stop.signal }),
  ).toMatchObject({ status: "stopped", cost: { usd: 0 }, attempts: [] });
  expect(writer.asked).toHaveLength(1);
});

test("whoever has left before does not hear that it is too dear, and no budget is asked", async () => {
  const stop = new AbortController();
  const budget = createBudget({ usd: 1 });
  const spend = vi.spyOn(budget, "spend");
  const { muse } = createWorld({ budget });

  const dear = new Muse({
    models: muse.models,
    prompts: { fact: { ...prompts.fact, most: { usd: 0 } } },
  });

  stop.abort();

  for (const one of [dear, muse]) {
    expect(
      await one.ask.fact({ topic: "a" }, { signal: stop.signal }),
    ).toMatchObject({ status: "stopped", attempts: [] });
  }

  expect(spend).not.toHaveBeenCalled();
});

test("whoever leaves the line for the money is not asked for, and pays nothing", async () => {
  const { muse, writer } = createWorld();
  const video = muse.budget({ usd: 0.0015 });
  const stop = new AbortController();
  const answering = createGate();

  writer.say("keep", { after: answering.opened });
  writer.say("drop");

  const first = video.ask.cut("scene");
  const second = video.ask.cut("scene", { signal: stop.signal });

  await waitForQuestion(writer);

  stop.abort();

  // The first one still has the money.
  expect(await second).toMatchObject({ status: "stopped", attempts: [] });

  answering.open();

  expect((await first).status).toBe("done");
  expect(writer.asked).toHaveLength(1);
  expect(video.budget.spent()).toBeCloseTo(ONE, 9);
});

test("whoever left while a budget thought about it is not asked for", async () => {
  const { muse, writer } = createWorld();
  const stop = new AbortController();
  const used: number[] = [];
  const thinking = createGate();
  const ready = createGate();

  const budget: Budget = {
    spend: async (_, work) => {
      thinking.open();
      await ready.opened;

      const done = await work();

      used.push(done.used);

      return { status: "done", value: done.value };
    },
  };

  const asked = muse.budget(budget).ask.cut("scene", { signal: stop.signal });

  await thinking.opened;
  stop.abort();

  expect((await asked).status).toBe("stopped");

  // The budget is not ready yet, and what it hears then is that nothing was used.
  ready.open();
  await vi.waitFor(() => expect(used).toEqual([0]), { interval: 1 });
  expect(writer.asked).toEqual([]);
}, 2_000);

test("an answer at the last moment is paid for, and nobody gets it", async () => {
  const { muse, writer } = createWorld();
  const stop = new AbortController();

  writer.say("keep");

  const budget: Budget = {
    spend: async (_, work) => {
      const { value } = await work();

      stop.abort();

      return { status: "done", value };
    },
  };

  expect(
    await muse.budget(budget).ask.cut("scene", { signal: stop.signal }),
  ).toMatchObject({
    status: "stopped",
    cost: { usd: ONE },
    attempts: [{ status: "stopped" }],
  });
});

test("a signal that lives as long as the app does not collect every question", async () => {
  const { muse, writer } = createWorld();
  const { signal } = new AbortController();
  const video = muse.budget({ usd: 1 });
  const came = vi.spyOn(signal, "addEventListener");
  const left = vi.spyOn(signal, "removeEventListener");

  const list = ({ mock }: typeof came | typeof left) =>
    new Set(mock.calls.map(([, listener]) => listener));

  for (const _ of [1, 2, 3, 4, 5]) {
    writer.say(MOON);
  }

  await video.ask.fact({ topic: "a" }, { signal });
  await video.ask.fact({ topic: "a" }, { signal, for: "1" });
  await video.stream.fact({ topic: "a" }, { signal }).answer;

  // There is money for one at a time, so the second one waits.
  const small = muse.budget({ usd: 0.0015 });
  const ask = () => small.ask.fact({ topic: "a" }, { signal });

  expect(await Promise.all([ask(), ask()])).toMatchObject([
    { status: "done" },
    { status: "done" },
  ]);

  expect(list(came).size).toBeGreaterThan(2);
  expect(list(left)).toEqual(list(came));
});

test("a model that says nothing is left after the timeout, and the next one is asked", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });

  onTestFinished(() => {
    vi.useRealTimers();
  });

  const { backup, muse, writer } = createWorld();

  writer.fail("silent");
  backup.say(MOON);

  const answer = muse.ask.fact({ topic: "a" });

  // The prompt says `timeout: "4s"`.
  await vi.advanceTimersByTimeAsync(3_999);
  expect(writer.asked).toHaveLength(1);
  expect(backup.asked).toEqual([]);

  await vi.advanceTimersByTimeAsync(1);

  expect(await answer).toMatchObject({
    status: "done",
    attempts: [{ status: "unavailable", because: "too slow" }, {}],
  });
  expect(writer.asked[0]?.signal.aborted).toBe(true);
});

test("an adapter that throws has broken, and its error goes nowhere", async () => {
  const { muse, writer } = createWorld();

  writer.fail("throws");

  expect(await muse.ask.cut("scene")).toMatchObject({
    status: "unavailable",
    because: "broken",
    again: { in: "30s" },
    cost: { usd: null },
    // Its name, so that somebody can look for it, and not its message.
    attempts: [{ code: "Error" }],
  });
});

test("whatever an adapter throws, nobody reads it", async () => {
  const model: Model = {
    price: { in: 1, out: 4 },
    ask: async () => {
      // Some SDKs throw what the provider sent.
      throw "One fact about a";
    },
  };

  const muse = new Muse({ models: { writer: model, backup: model }, prompts });
  const { attempts } = await muse.ask.fact({ topic: "a" });

  expect(attempts).toHaveLength(2);
  expect(JSON.stringify(attempts)).not.toContain("One fact about a");
  expect(attempts[0]).not.toHaveProperty("code");
});

test("whoever left the line of a slow budget takes no lease again", async () => {
  let time = 1_000_000;

  const now = () => time;
  const store = createMemoryStore({ now });
  const taken = vi.spyOn(store, "take");
  const dropped = vi.spyOn(store, "drop");
  const { muse, writer } = createWorld({ now, store });
  const stop = new AbortController();
  const thinking = createGate();
  const ready = createGate();
  const paid = createGate();

  const budget: Budget = {
    spend: async (_, work) => {
      thinking.open();
      await ready.opened;

      const done = await work();

      paid.open();

      return { status: "done", value: done.value };
    },
  };

  const asked = muse
    .budget(budget)
    .ask.cut("scene", { for: "1", signal: stop.signal });

  await thinking.opened;
  stop.abort();

  expect((await asked).status).toBe("stopped");
  expect(dropped).toHaveBeenCalledOnce();

  // Long enough for the lease to run out, so whoever has it would have to take it again.
  time += 60_000;
  ready.open();
  await paid.opened;

  expect(taken).toHaveBeenCalledOnce();
  expect(writer.asked).toEqual([]);
}, 2_000);

test("a check that throws because you have left is no error, and the answer is paid", async () => {
  const stop = new AbortController();
  const { model, say } = createMockModel();

  const muse = new Muse({
    models: { writer: model },
    prompts: {
      fact: prompt({
        input: z.string(),
        output: z.string(),
        models: ["writer"],
        maxTokens: 100,
        checks: [
          () => {
            stop.abort();

            throw new Error("The page is gone");
          },
        ],
        write: (topic) => topic,
      }),
    },
  });

  say("Moon");

  expect(await muse.ask.fact("space", { signal: stop.signal })).toMatchObject({
    status: "stopped",
    cost: { usd: ONE },
    attempts: [{ status: "stopped" }],
  });
});
