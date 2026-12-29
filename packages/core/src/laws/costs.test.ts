import { createGate } from "src/laws/createGate.fixture";
import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { createMemoryCosts } from "src/mock/createMemoryCosts";
import { createMemoryStore } from "src/mock/createMemoryStore";
import { createMockModel } from "src/mock/createMockModel";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { expect, onTestFinished, test, vi } from "vitest";
import { z } from "zod";

// Whatever was asked is written down once, by prompt and model, and an unknown cost is no zero.

const SPACE = { topic: "space" };
const TODAY = { days: 1 };

const read = async (costs: ReturnType<typeof createMemoryCosts>) =>
  (await costs.read({ days: 2 })).map(({ day, ...line }) => {
    expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    return line;
  });

test("every attempt is written down, under its prompt and its model", async () => {
  const costs = createMemoryCosts();
  const { backup, muse, writer } = createWorld({ costs });

  writer.say({ title: "no text" });
  backup.say(MOON);
  writer.say(MOON);
  writer.say("keep");

  await muse.ask.fact(SPACE);
  await muse.budget({ usd: 1 }).ask.fact(SPACE);
  await muse.stream.cut("scene").answer;

  const one = { attempts: 1, micro: 300, unknown: 0 };

  expect(await read(costs)).toEqual([
    { prompt: "fact", model: "writer", ...one, attempts: 2, micro: 600 },
    { prompt: "fact", model: "backup", ...one },
    { prompt: "cut", model: "writer", ...one },
  ]);
  expect(muse.diagnostics.get().map((one) => one.costs)).toEqual([
    "kept",
    "kept",
    "kept",
  ]);
  expect(muse.costs).toBe(costs);
});

test("two attempts of one model are one line, and one that nobody knows is counted apart", async () => {
  const costs = createMemoryCosts();
  const { muse, writer } = createWorld({ costs });

  writer.fail("broken");
  await muse.ask.fact(SPACE);

  writer.say({ text: "not shorter at all" });
  writer.say({ text: "short" });
  await muse.ask.shorter({ text: "a text" });

  expect(await read(costs)).toEqual([
    { prompt: "fact", model: "writer", attempts: 1, micro: 0, unknown: 1 },
    { prompt: "fact", model: "backup", attempts: 1, micro: 0, unknown: 1 },
    { prompt: "shorter", model: "writer", attempts: 2, micro: 600, unknown: 0 },
  ]);
});

test("whoever asks nobody writes nothing", async () => {
  const costs = createMemoryCosts();

  const { muse, writer } = createWorld({ costs, store: createMemoryStore() });

  writer.say(MOON);
  await muse.ask.fact(SPACE, { for: "one" });
  // The first one is kept, and nobody could pay for the second.
  await muse.ask.fact(SPACE, { for: "one" });
  await muse.budget({ usd: 0.0001 }).ask.fact(SPACE);

  expect(await costs.read(TODAY)).toMatchObject([{ attempts: 1 }]);
  expect(muse.diagnostics.get().map((one) => one.costs)).toEqual([
    "kept",
    null,
    null,
  ]);
});

test("when nobody can write it down, the answer is there all the same", async () => {
  const { muse, writer } = createWorld({
    costs: {
      add: async () => {
        throw new Error("The database is away");
      },
      read: async () => [],
    },
  });

  writer.say(MOON);

  expect(await muse.ask.fact(SPACE)).toMatchObject({ status: "done" });
  expect(muse.diagnostics.get()).toMatchObject([{ costs: "broken" }]);
});

test("a check that throws has a bill, too", async () => {
  const costs = createMemoryCosts();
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
            throw new Error("a secret row is missing");
          },
        ],
        write: (topic) => topic,
      }),
    },
    costs,
  });

  say("Moon");

  await expect(muse.ask.fact("space")).rejects.toThrow("a secret row");
  expect(await read(costs)).toEqual([
    { prompt: "fact", model: "writer", attempts: 1, micro: 300, unknown: 0 },
  ]);
  expect(muse.diagnostics.get()).toMatchObject([
    {
      status: "failed",
      store: null,
      costs: "kept",
      cost: { usd: 0.0003 },
      attempts: [{ model: "writer", status: "failed" }],
    },
  ]);
  expect(JSON.stringify(muse.diagnostics.get())).not.toContain("secret");
});

test("a database that says nothing does not keep the answer for ever", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });

  const adding = createGate();

  const { muse, writer } = createWorld({
    costs: {
      read: async () => [],
      add: () => {
        adding.open();

        return new Promise(() => {});
      },
    },
  });

  writer.say(MOON);

  const answer = muse.ask.fact(SPACE);

  await adding.opened;
  await vi.advanceTimersByTimeAsync(4_999);
  expect(muse.diagnostics.get()).toEqual([]);
  await vi.advanceTimersByTimeAsync(1);

  expect((await answer).status).toBe("done");
  expect(muse.diagnostics.get().at(-1)?.costs).toBe("broken");
}, 2_000);
