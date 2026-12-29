import { createGate } from "src/laws/createGate.fixture";
import { createWorld } from "src/laws/createWorld.fixture";
import { ONE } from "src/laws/ONE.fixture";
import { waitForQuestion } from "src/laws/waitForQuestion.fixture";
import type { Budget } from "src/types/Budget";
import { createBudget } from "src/utils/createBudget";
import { createMockEmbedder } from "src/mock/createMockEmbedder";
import { joinBudgets } from "src/utils/joinBudgets";
import { Muse } from "src/utils/Muse";
import { expect, test } from "vitest";

// Law 2, with a budget for the whole `Muse`: whoever asks, and however, it is never spent above.

test("every question is paid from the budget of the Muse, however it is asked", async () => {
  const app = createBudget({ usd: 1 });
  const { muse, writer } = createWorld({ budget: app });

  writer.say("keep");
  writer.say("drop");
  writer.say("keep");

  await muse.ask.cut("scene");
  await muse.stream.cut("scene").answer;
  expect(app.spent()).toBe(2 * ONE);

  const video = muse.budget({ usd: 0.5 });

  await video.ask.cut("scene");
  expect(video.budget.spent()).toBe(ONE);
  expect(app.spent()).toBe(3 * ONE);
});

test("vectors, too", async () => {
  const app = createBudget({ usd: 1 });
  const small = createMockEmbedder();

  const muse = new Muse({
    models: { small: small.model },
    prompts: {},
    budget: app,
  });

  const { cost } = await muse.embed(["The moon"], { models: ["small"] });

  expect(app.spent()).toBe(cost.usd);
  expect(app.spent()).toBeGreaterThan(0);
});

test("when one of the two has not enough, nobody is asked, and nothing is held", async () => {
  const poor = createBudget({ usd: 0.0001 });
  const rich = createBudget({ usd: 1 });
  const { muse, writer } = createWorld({ budget: poor });
  const other = createWorld({ budget: rich });

  const refusal = {
    status: "too expensive",
    because: "budget",
    cost: { usd: 0 },
  };

  expect(await muse.budget(rich).ask.cut("scene")).toMatchObject(refusal);
  expect(await other.muse.budget(poor).ask.cut("scene")).toMatchObject(refusal);
  expect([...writer.asked, ...other.writer.asked]).toEqual([]);
  expect([rich.spent(), rich.left(), poor.spent()]).toEqual([0, 1, 0]);
});

test("many questions with budgets of their own do not spend the big one twice", async () => {
  const app = createBudget({ usd: 0.004 });
  const { muse, writer } = createWorld({ budget: app });
  const scenes = Array.from({ length: 20 }, (_, index) => `scene ${index}`);

  for (const _ of scenes) {
    writer.say("keep", { after: "1ms" });
  }

  const answers = await Promise.all(
    scenes.map((scene) => muse.budget({ usd: 0.01 }).ask.cut(scene)),
  );

  const good = answers.filter(({ status }) => status === "done");

  expect(app.spent()).toBeLessThanOrEqual(0.004);
  expect(app.spent()).toBeCloseTo(good.length * ONE);
  expect(good.length).toBeGreaterThan(5);
});

test("whoever leaves the line of the second one gives the first one back", async () => {
  const answering = createGate();
  const app = createBudget({ usd: 1 });
  const own = createBudget({ usd: 0.0015 });
  const { muse, writer } = createWorld({ budget: app });
  const stop = new AbortController();
  const { ask } = muse.budget(own);

  writer.say("keep", { after: answering.opened });

  const first = ask.cut("scene");

  await waitForQuestion(writer);

  const held = app.left();
  const second = ask.cut("scene", { signal: stop.signal });

  await expect.poll(app.left).toBeLessThan(held);
  stop.abort();

  expect(await second).toMatchObject({ status: "stopped", cost: { usd: 0 } });
  await expect.poll(app.left).toBe(held);
  answering.open();
  expect(await first).toMatchObject({ status: "done" });
  expect(own.spent()).toBe(ONE);
});

test("both hear whether the answer was good, and the same name", async () => {
  const heard: string[] = [];

  const create = (who: string): Budget => ({
    spend: async ({ id }, work) => {
      const { isGood, used, value } = await work();

      heard.push(`${who} ${id.split(":")[0]} ${isGood} ${used}`);

      return { status: "done", value };
    },
  });

  const { muse, writer } = createWorld({ budget: create("app") });
  const { ask } = muse.budget(create("customer"));

  writer.say("keep");
  writer.say("maybe");
  await ask.cut("scene");
  await ask.cut("scene");

  expect(heard).toEqual([
    "customer cut true 300",
    "app cut true 300",
    "customer cut false 300",
    "app cut false 300",
  ]);
});

test("one budget that is given twice pays once, and does not wait for itself", async () => {
  // Enough for one worst price, and not for two.
  const day = createBudget({ usd: 0.0015 });
  const { muse, writer } = createWorld({ budget: day });

  writer.say("keep");
  writer.say("keep");

  const twice = muse.budget(joinBudgets(day, createBudget({ usd: 1 })));

  expect((await muse.budget(day).ask.cut("scene")).status).toBe("done");
  expect((await twice.ask.cut("scene")).status).toBe("done");
  expect(day.spent()).toBe(2 * ONE);
}, 2_000);

test("two that are joined in both orders do not wait for each other for ever", async () => {
  const [one, other] = [
    createBudget({ usd: 0.0015 }),
    createBudget({ usd: 0.0015 }),
  ];

  const berlin = createWorld({ budget: one });
  const tokyo = createWorld({ budget: other });

  berlin.writer.say("keep");
  tokyo.writer.say("keep");

  const answers = await Promise.all([
    berlin.muse.budget(other).ask.cut("scene"),
    tokyo.muse.budget(one).ask.cut("scene"),
  ]);

  expect(answers.map(({ status }) => status)).toEqual(["done", "done"]);
  expect([one.spent(), other.spent()]).toEqual([2 * ONE, 2 * ONE]);
}, 2_000);

const AWAY = new Error("the database is away");

test("when the second one breaks before the question, the first one pays nothing", async () => {
  const app = createBudget({ usd: 1 });
  const { muse, writer } = createWorld({ budget: app });

  const { ask } = muse.budget({
    spend: async () => {
      throw AWAY;
    },
  });

  await expect(ask.cut("scene")).rejects.toBe(AWAY);
  expect(writer.asked).toEqual([]);
  expect([app.spent(), app.left()]).toEqual([0, 1]);
});

test("when the second one breaks after it, the first one pays what it was, and for no answer", async () => {
  const heard: { used: number; isGood: boolean }[] = [];

  const app: Budget = {
    spend: async (_, work) => {
      const { isGood, used, value } = await work();

      heard.push({ used, isGood });

      return { status: "done", value };
    },
  };

  const { muse, writer } = createWorld({ budget: app });

  const { ask } = muse.budget({
    spend: async (_, work) => {
      await work();

      throw AWAY;
    },
  });

  writer.say("keep");

  await expect(ask.cut("scene")).rejects.toBe(AWAY);
  expect(heard).toEqual([{ used: 300, isGood: false }]);
});

test("and when the work itself breaks, nobody knows, so all of them pay the worst", async () => {
  const [one, other] = [createBudget({ usd: 1 }), createBudget({ usd: 1 })];

  await expect(
    joinBudgets(one, other).spend({ id: "cut:1:0", most: 500 }, async () => {
      throw AWAY;
    }),
  ).rejects.toBe(AWAY);
  expect([one.spent(), other.spent()]).toEqual([0.0005, 0.0005]);
});
