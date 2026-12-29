import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { createMemoryStore } from "src/mock/createMemoryStore";
import { createTestMuse } from "src/testing/createTestMuse";
import { expect, test } from "vitest";

const app = createWorld({ price: { in: 2, out: 8 } });

test("it says what the test says, and nobody of the real ones is asked", async () => {
  const { models, muse, say } = createTestMuse(app.muse);

  say.fact(MOON);

  expect(await muse.ask.fact({ topic: "space" })).toMatchObject({
    status: "done",
    data: MOON,
    cost: { usd: 0.0006 },
  });
  expect(models.writer.asked).toHaveLength(1);
  expect(app.writer.asked).toEqual([]);
});

test("every prompt gets its own line, in whatever order they ask", async () => {
  const { models, muse, say } = createTestMuse(app.muse);

  say.cut("drop", { after: "1ms" });
  say.fact(MOON);

  expect((await muse.ask.fact({ topic: "space" })).status).toBe("done");
  expect(await muse.ask.cut("scene")).toMatchObject({ data: "drop" });
  expect(models.writer.left()).toBe(0);
});

test("a test does not wait a minute", async () => {
  const { models, muse } = createTestMuse(app.muse, { timeout: "10ms" });

  models.writer.fail("silent");

  expect(await muse.ask.cut("scene")).toMatchObject({
    status: "unavailable",
    because: "too slow",
  });
});

test("a test may have a store", async () => {
  const { muse, say } = createTestMuse(app.muse, {
    store: createMemoryStore(),
  });

  say.cut("keep");
  await muse.ask.cut("scene", { for: "1" });

  expect(await muse.ask.cut("scene", { for: "1" })).toMatchObject({
    status: "done",
    data: "keep",
    cost: { usd: 0 },
  });
});

test("of many at once, everyone gets the answer to their own question", async () => {
  const { muse, say } = createTestMuse(app.muse);
  const topics = ["the Moon", "a lamp", "rain"];

  for (const _ of topics) {
    say.fact(({ say: parts }) => ({ title: JSON.stringify(parts), text: "" }));
  }

  const answers = await Promise.all(
    topics.map(async (topic) => ({
      topic,
      answer: await muse.ask.fact({ topic }),
    })),
  );

  for (const { answer, topic } of answers) {
    expect(answer).toHaveProperty("data.title", expect.stringContaining(topic));
  }
});
