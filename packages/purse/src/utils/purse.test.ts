import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { testBudget } from "@priemskiyyy/muse/testing";
import { createBooks } from "src/utils/createBooks.fixture";
import { purse } from "src/utils/purse";
import { usd } from "src/utils/usd";
import { expect, test, vi } from "vitest";
import { z } from "zod";

const MOON = { title: "Moon" };

/** What one answer of a mock model costs. */
const COST = 300;

testBudget({
  name: "Purse",
  test,
  create: async (of) => {
    const { app } = await createBooks({ micros: usd(of.usd) });

    return purse({ own: app.micros });
  },
});

const createMuse = () => {
  const writer = createMockModel();

  const muse = new Muse({
    models: { writer: writer.model },
    prompts: {
      fact: prompt({
        input: z.string(),
        output: z.object({ title: z.string() }),
        models: ["writer"],
        maxTokens: 100,
        repair: 1,
        write: (topic) => topic,
      }),
    },
  });

  return { muse, writer };
};

test("you pay for a wrong answer, and a customer pays for the good one only", async () => {
  const { muse, writer } = createMuse();
  const { ada, app } = await createBooks({ micros: usd(1), credits: 20 });

  const { ask } = muse.budget(
    purse({ own: app.micros, customer: ada.credits, price: 5 }),
  );

  writer.say({ title: 1 });
  writer.say(MOON);

  expect(await ask.fact("space")).toMatchObject({ status: "done", data: MOON });
  expect(await app.micros.left()).toBe(usd(1) - 2 * COST);
  expect(await ada.credits.left()).toBe(15);

  writer.say({ title: 1 });
  writer.say({ title: 2 });

  expect((await ask.fact("space")).status).toBe("invalid");
  expect(await app.micros.left()).toBe(usd(1) - 4 * COST);
  expect(await ada.credits.left()).toBe(15);
});

test("a customer who pays by the cost does so also when you pay, too", async () => {
  const { muse, writer } = createMuse();
  const { ada, app } = await createBooks({ micros: usd(1), credits: 30 });

  writer.say(MOON);

  await muse
    .budget(
      purse({
        own: app.micros,
        customer: ada.credits,
        price: (cost) => Math.ceil(cost * 20_000),
      }),
    )
    .ask.fact("space");

  expect(await app.micros.left()).toBe(usd(1) - COST);
  expect(await ada.credits.left()).toBe(30 - 6);
});

test("the log says which prompt it was", async () => {
  const { muse, writer } = createMuse();
  const { app } = await createBooks({ micros: usd(1) });

  writer.say(MOON);
  await muse.budget(purse({ own: app.micros })).ask.fact("space");

  expect(await app.micros.used({ last: "1d" })).toMatchObject([
    { kind: "fact", units: COST },
  ]);
});

test("whoever cannot pay is asked for nothing, and the other one keeps everything", async () => {
  const { muse, writer } = createMuse();
  const poor = await createBooks({ micros: usd(1), credits: 4 });
  const broke = await createBooks({ micros: 10, credits: 20 });

  for (const { ada, app } of [poor, broke]) {
    const { ask } = muse.budget(
      purse({ own: app.micros, customer: ada.credits, price: 5 }),
    );

    expect(await ask.fact("space")).toMatchObject({
      status: "too expensive",
      because: "budget",
    });
  }

  expect(writer.asked).toHaveLength(0);
  expect(await poor.app.micros.left()).toBe(usd(1));
  expect(await poor.ada.credits.left()).toBe(4);
  expect(await broke.app.micros.left()).toBe(10);
  expect(await broke.ada.credits.left()).toBe(20);
});

test.each([
  { name: "what it has cost you", price: undefined, paid: COST },
  {
    name: "more than it has cost you",
    price: (cost: number) => Math.ceil(cost * 20_000),
    paid: 6,
  },
  { name: "nothing", price: 0, paid: 0 },
])("a customer pays $name", async ({ paid, price }) => {
  const { muse, writer } = createMuse();
  const { ada } = await createBooks({ credits: usd(1) });

  writer.say(MOON);

  await muse
    .budget(
      purse({
        customer: ada.credits,
        ...(price === undefined ? {} : { price }),
      }),
    )
    .ask.fact("space");

  expect(await ada.credits.left()).toBe(usd(1) - paid);
});

test("when it breaks in the middle, the customer gets everything back, and you may have a bill", async () => {
  const { ada, app } = await createBooks({ micros: 1_000, credits: 20 });
  const budget = purse({ own: app.micros, customer: ada.credits, price: 5 });

  const crash = budget.spend({ id: "fact:1", most: 700 }, async () => {
    throw new Error("the line broke");
  });

  await expect(crash).rejects.toThrow("the line broke");
  expect(await ada.credits.left()).toBe(20);
  expect(await app.micros.left()).toBe(300);
});

test("when your server dies in the middle, the customer gets everything back soon, and you may have a bill", async () => {
  let now = Date.UTC(2026, 11, 28);

  const { ada, app } = await createBooks({
    micros: 1_000,
    credits: 20,
    now: () => now,
  });

  const budget = purse({ own: app.micros, customer: ada.credits, price: 5 });

  await new Promise<void>((resolve, reject) => {
    const dead = budget.spend({ id: "fact:1", most: 700 }, () => {
      resolve();

      // Nobody ever says how it ended.
      return new Promise<never>(() => {});
    });

    dead.catch(reject);
  });

  now += 11 * 60_000;

  expect(await ada.credits.left()).toBe(20);
  expect(await app.micros.left()).toBe(300);
});

test("when it was dearer than there is, nothing is left, and the next one is asked for nothing", async () => {
  const { muse, writer } = createMuse();
  const { app } = await createBooks({ micros: 1_500 });
  const { ask } = muse.budget(purse({ own: app.micros }));

  writer.fail("dearer than it said");
  await ask.fact("space");

  expect(await app.micros.left()).toBe(0);
  expect((await ask.fact("space")).status).toBe("too expensive");
  expect(writer.asked).toHaveLength(1);
});

test("when a customer cannot be charged, they get no answer and keep everything, and you have a bill", async () => {
  const { muse, writer } = createMuse();
  const { ada, app } = await createBooks({ micros: usd(1), credits: 20 });

  vi.spyOn(ada.credits, "charge").mockRejectedValueOnce(
    new Error("the database is away"),
  );
  writer.say(MOON);

  const { ask } = muse.budget(
    purse({ own: app.micros, customer: ada.credits, price: 5 }),
  );

  await expect(ask.fact("space")).rejects.toThrow("the database is away");
  expect(await ada.credits.left()).toBe(20);
  expect(await app.micros.left()).toBeLessThanOrEqual(usd(1) - COST);
});

test("forty at once never spend more than there is, and the books are right", async () => {
  const { muse, writer } = createMuse();
  const { ada, app } = await createBooks({ micros: 5_000, credits: 40 });

  const { ask } = muse.budget(
    purse({ own: app.micros, customer: ada.credits, price: 5 }),
  );

  for (let index = 0; index < 40; index += 1) {
    writer.say(MOON, { after: "2ms" });
  }

  const answers = await Promise.all(
    Array.from({ length: 40 }, () => ask.fact("space")),
  );

  const done = answers.filter(({ status }) => status === "done").length;

  expect(done).toBeGreaterThan(0);
  expect(writer.asked).toHaveLength(done);
  expect(await ada.credits.left()).toBe(40 - done * 5);
  expect(await app.micros.left()).toBe(5_000 - done * COST);
});
