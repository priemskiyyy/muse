import { createGate } from "src/laws/createGate.fixture";
import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { ONE } from "src/laws/ONE.fixture";
import { waitForQuestion } from "src/laws/waitForQuestion.fixture";
import { createMemoryCosts } from "src/mock/createMemoryCosts";
import { createMockModel } from "src/mock/createMockModel";
import type { Budget } from "src/types/Budget";
import { createBudget } from "src/utils/createBudget";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { expect, test } from "vitest";
import { z } from "zod";

// Law 2: what was spent and the worst price of the next attempt are never above `most`.
// Law 3: the cost has every attempt that was billed, and unknown is `null`.

test("nobody is asked when the next attempt could be too much", async () => {
  // The worst of one attempt is above 0.007, and `most` is 0.01.
  const { backup, muse, writer } = createWorld({ price: { in: 1, out: 70 } });

  writer.fail("refused");
  backup.fail("refused");

  expect(await muse.ask.fact({ topic: "space" })).toMatchObject({
    status: "refused",
    attempts: [
      { status: "refused" },
      { status: "too expensive", because: "most" },
    ],
  });
  expect(backup.asked).toEqual([]);
});

test("what a model cost that broke counts as its worst", async () => {
  const { backup, muse, writer } = createWorld({ price: { in: 1, out: 70 } });

  writer.fail("offline");

  expect(await muse.ask.fact({ topic: "space" })).toMatchObject({
    status: "unavailable",
    cost: { usd: null },
    attempts: [
      { status: "unavailable" },
      { status: "too expensive", because: "most" },
    ],
  });
  expect(backup.asked).toEqual([]);
});

test("nobody is asked when already the first one could be too much", async () => {
  const { backup, muse, writer } = createWorld({ price: { in: 1, out: 200 } });

  expect(await muse.ask.fact({ topic: "space" })).toMatchObject({
    status: "too expensive",
    because: "most",
    cost: { usd: 0 },
  });
  expect([...writer.asked, ...backup.asked]).toEqual([]);
});

test("a sign counts with all of its bytes, because three tokens hide in one", async () => {
  const { muse } = createWorld();
  const topic = "\u{1F30D}".repeat(3_000);

  expect(topic.length * 1e-6).toBeLessThan(0.0095);
  expect((await muse.ask.fact({ topic })).status).toBe("too expensive");
});

test("a model whose price nobody knows is not asked where there is a limit", async () => {
  const { muse, writer } = createWorld({ price: null });

  expect(await muse.ask.fact({ topic: "space" })).toMatchObject({
    status: "too expensive",
    because: "no price",
  });
  expect(writer.asked).toEqual([]);

  const video = muse.budget({ usd: 5 });

  expect(await video.ask.day("Monday")).toMatchObject({
    status: "too expensive",
    because: "no price",
  });

  writer.say({ day: "Monday" });

  expect(await muse.ask.day("Monday")).toMatchObject({
    status: "done",
    cost: { usd: null, tokens: { in: 100, out: 50 } },
  });
});

test("a picture needs a price of its own", async () => {
  const { muse } = createWorld({ price: { in: 1, out: 4 } });
  const photo = "https://x.test/a.png";

  expect(await muse.ask.look({ photo })).toMatchObject({
    status: "too expensive",
    because: "no price",
  });

  const priced = createWorld({ price: { in: 1, out: 4, image: 0.03 } });

  expect(await priced.muse.ask.look({ photo })).toMatchObject({
    status: "too expensive",
    because: "most",
  });
});

test("a model that is too expensive is passed over, because the next may be cheaper", async () => {
  const { backup, muse, writer } = createWorld();

  writer.model.price = { in: 1, out: 200 };
  backup.say(MOON);

  expect(await muse.ask.fact({ topic: "space" })).toMatchObject({
    status: "done",
    model: "backup",
  });
  expect(writer.asked).toEqual([]);
});

test("every attempt is in the cost, and what nobody knows is null", async () => {
  const { backup, muse, writer } = createWorld();

  writer.fail("garbled");
  backup.say(MOON);

  const { cost } = await muse.ask.fact({ topic: "a" });

  expect(cost.usd).toBeCloseTo(2 * ONE, 9);
  expect(cost.tokens).toEqual({ in: 200, out: 100 });

  writer.fail("too busy");
  backup.say(MOON);

  // A 429 costs nothing.
  expect((await muse.ask.fact({ topic: "a" })).cost.usd).toBeCloseTo(ONE, 9);

  writer.fail("offline");
  backup.say(MOON);

  expect((await muse.ask.fact({ topic: "a" })).cost).toEqual({
    usd: null,
    tokens: null,
  });
});

test("a model that took more than its price says is written down as it is, and that was the last one", async () => {
  const { backup, muse, writer } = createWorld();

  writer.fail("dearer than it said");
  backup.say(MOON);

  expect(await muse.ask.fact({ topic: "a" })).toMatchObject({
    status: "invalid",
    cost: { usd: 1_000 },
    attempts: [{ status: "invalid" }, { status: "too expensive" }],
  });
});

test("a cost that is no number is an unknown one", async () => {
  const { muse, writer } = createWorld();
  const { model } = writer;

  model.ask = async () => ({
    status: "said",
    value: { day: "Monday" },
    cost: { usd: NaN, tokens: { in: -1, out: 0 } },
  });

  expect((await muse.ask.day("x")).cost).toEqual({ usd: null, tokens: null });
});

test("a budget holds, also with twenty at once, and it waits before it says no", async () => {
  const { muse, writer } = createWorld({ price: { in: 1, out: 4 } });

  for (let turn = 0; turn < 20; turn += 1) {
    writer.say("keep", { after: "2ms" });
  }

  const video = muse.budget({ usd: 0.004 });

  const all = await Promise.all(
    Array.from({ length: 20 }, () => video.ask.cut("scene")),
  );

  const done = all.filter(({ status }) => status === "done").length;

  // Without waiting it would be 3.
  expect(done).toBeGreaterThanOrEqual(9);
  expect(done).toBeLessThan(20);
  expect(video.budget.spent()).toBeLessThanOrEqual(0.004);
  expect(video.budget.spent()).toBeCloseTo(done * ONE, 9);
  expect(video.budget.left()).toBeCloseTo(0.004 - done * ONE, 9);
  expect(writer.asked).toHaveLength(done);

  for (const answer of all) {
    if (answer.status !== "done") {
      expect(answer).toMatchObject({
        status: "too expensive",
        because: "budget",
      });
    }
  }
});

test("whoever can never pay hears so at once, and does not wait for the others", async () => {
  const budget = createBudget({ usd: 1 });
  const working = createGate();

  const first = budget.spend({ id: "fact:1", most: 600_000 }, async () => {
    await working.opened;

    return { used: 0, isGood: true, value: null };
  });

  expect(
    await budget.spend({ id: "fact:2", most: 1_000_001 }, async () => ({
      used: 0,
      isGood: true,
      value: null,
    })),
  ).toEqual({ status: "not enough" });

  working.open();
  expect((await first).status).toBe("done");
});

test("a budget takes the worst price when nobody knows the real one", async () => {
  const budget = createBudget({ usd: 0.01 });

  await expect(
    budget.spend({ id: "fact:1", most: 4_000 }, async () => {
      throw new Error("crash");
    }),
  ).rejects.toThrow("crash");
  expect(budget.spent()).toBeCloseTo(0.004, 9);

  const { backup, muse, writer } = createWorld();
  const mine = muse.budget({ usd: 0.01 });

  writer.fail("offline");
  backup.say(MOON);

  const { cost } = await mine.ask.fact({ topic: "a" });

  expect(cost.usd).toBeNull();
  expect(mine.budget.spent()).toBeGreaterThan(2 * ONE);
});

test("one budget can be shared by two", async () => {
  const [one, other] = [createWorld(), createWorld()];
  const budget = createBudget({ usd: 1 });

  one.writer.say("keep");
  other.writer.say("drop");

  await one.muse.budget(budget).ask.cut("scene");
  await other.muse.budget(budget).ask.cut("scene");

  expect(budget.spent()).toBeCloseTo(2 * ONE, 9);
});

test.each([NaN, -1, Infinity])("%s dollars are no budget", (usd) => {
  expect(() => createBudget({ usd })).toThrow(
    expect.objectContaining({ code: "bad budget" }),
  );
});

test("a quote says what one attempt may cost, and asks nobody", async () => {
  const { muse, writer } = createWorld();

  writer.model.price = null;

  const [first, second] = await muse.quote.fact({ topic: "space" });

  expect(first).toEqual({ model: "writer", most: null });
  expect(second?.model).toBe("backup");
  expect(second?.most?.usd).toBeGreaterThan(ONE);
  expect(second?.most?.usd).toBeLessThan(0.01);
  expect(writer.asked).toEqual([]);
});

test("a budget hears of each attempt whether its answer is good", async () => {
  const { backup, muse, writer } = createWorld();
  const heard: { id: string; isGood: boolean }[] = [];

  const budget: Budget = {
    spend: async ({ id }, work) => {
      const { isGood, value } = await work();

      heard.push({ id, isGood });

      return { status: "done", value };
    },
  };

  const { ask } = muse.budget(budget);

  writer.say({ title: 1 });
  backup.say(MOON);
  await ask.fact({ topic: "space" });

  writer.say({ text: "one two three" });
  writer.say({ text: "one" });
  await ask.shorter({ text: "one two" });

  expect(heard.map(({ isGood }) => isGood)).toEqual([false, true, false, true]);
  expect(heard[0]?.id).toMatch(/^fact:[0-9a-f]+:0$/);
  expect(new Set(heard.map(({ id }) => id)).size).toBe(4);
});

test("a check that throws is a mistake of yours, and the answer was paid for", async () => {
  const writer = createMockModel();
  const budget = createBudget({ usd: 1 });

  const muse = new Muse({
    models: { writer: writer.model },
    prompts: {
      fact: prompt({
        input: z.string(),
        output: z.object({ title: z.string() }),
        models: ["writer"],
        maxTokens: 100,
        checks: [
          () => {
            throw new Error("no such row");
          },
        ],
        write: (topic) => topic,
      }),
    },
  });

  writer.say({ title: "Moon" });

  await expect(muse.budget(budget).ask.fact("space")).rejects.toThrow(
    "no such row",
  );
  // What it really was, and not the worst that it could have been.
  expect(budget.spent()).toBe(0.0003);
});

test("every function of a Muse works on its own", async () => {
  const { muse, writer } = createWorld();
  const { budget } = muse;

  writer.say(MOON);

  const mine = budget({ usd: 0.01 });

  expect(await mine.ask.fact({ topic: "space" })).toMatchObject({
    status: "done",
  });
  expect(mine.budget.spent()).toBe(0.0003);
});

test("a budget that breaks when it pays leaves the attempt on the bill", async () => {
  const costs = createMemoryCosts();
  const { muse, writer } = createWorld({ costs });

  const away: Budget = {
    spend: async (_, work) => {
      await work();

      throw new Error("the database is away");
    },
  };

  writer.say(MOON);

  await expect(muse.budget(away).ask.fact({ topic: "x" })).rejects.toThrow(
    "the database is away",
  );
  expect(muse.diagnostics.get().at(-1)).toMatchObject({
    status: "failed",
    cost: { usd: ONE },
    attempts: [{ model: "writer", status: "said" }],
  });
  expect(await costs.read({ days: 2 })).toMatchObject([{ micro: 300 }]);
});

test("a budget that breaks while the model still writes waits for the bill, too", async () => {
  const { muse, writer } = createWorld();
  const answering = createGate();

  const away: Budget = {
    spend: async (_, work) => {
      await Promise.race([work(), waitForQuestion(writer)]);
      answering.open();

      throw new Error("the line broke");
    },
  };

  writer.say(MOON, { after: answering.opened });

  await expect(muse.budget(away).ask.fact({ topic: "x" })).rejects.toThrow(
    "the line broke",
  );
  expect(muse.diagnostics.get().at(-1)?.cost).toMatchObject({ usd: ONE });
});

test("an answer that comes when somebody has left is good for nobody", async () => {
  const stop = new AbortController();
  const writer = createMockModel();
  const heard: boolean[] = [];

  const muse = new Muse({
    models: { writer: writer.model },
    prompts: {
      fact: prompt({
        input: z.string(),
        output: z.object({ title: z.string() }),
        models: ["writer"],
        maxTokens: 100,
        checks: [
          () => {
            stop.abort();

            return null;
          },
        ],
        write: (topic) => topic,
      }),
    },
  });

  const budget: Budget = {
    spend: async (_, work) => {
      const { isGood, value } = await work();

      heard.push(isGood);

      return { status: "done", value };
    },
  };

  writer.say({ title: "Moon" });

  const { ask } = muse.budget(budget);

  expect((await ask.fact("space", { signal: stop.signal })).status).toBe(
    "stopped",
  );
  // So no customer of yours pays for it.
  expect(heard).toEqual([false]);
});

test("whoever writes into an answer does not write into the diagnostics", async () => {
  const { backup, muse, writer } = createWorld();

  writer.fail("offline");
  backup.fail("offline");

  const answer = await muse.ask.fact({ topic: "x" });

  for (const { cost } of [answer, ...answer.attempts]) {
    cost.usd = 0;
  }

  const [one] = muse.diagnostics.get();

  expect(one?.cost.usd).toBeNull();
  expect(one?.attempts.map(({ cost }) => cost.usd)).toEqual([null, null]);
});
