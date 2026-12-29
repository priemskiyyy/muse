import { createWorld } from "src/laws/createWorld.fixture";
import { ONE } from "src/laws/ONE.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { createMockEmbedder } from "src/mock/createMockEmbedder";
import { createMemoryCosts } from "src/mock/createMemoryCosts";
import { createMockModel } from "src/mock/createMockModel";
import { createTape } from "src/testing/createTape";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { tool } from "src/utils/tool";
import { expect, test } from "vitest";
import { z } from "zod";

const SPACE = { topic: "space" };

/** What a file does to it. */
const save = (tape: ReturnType<typeof createTape>): unknown =>
  JSON.parse(JSON.stringify(tape.lines()));

test("a real answer comes again without a network, with its price", async () => {
  const app = createWorld();
  const tape = createTape();

  app.writer.say(MOON);

  const first = await tape.record(app.muse).ask.fact(SPACE);
  const { muse } = createWorld();
  const again = await createTape(save(tape)).play(muse).ask.fact(SPACE);

  expect(first).toMatchObject({ status: "done", data: MOON });
  expect(again).toMatchObject({
    status: "done",
    data: MOON,
    model: "writer",
    cost: first.cost,
  });
});

test("what is on it is not asked and not paid twice", async () => {
  const { muse, writer } = createWorld();
  const tape = createTape();
  const recorded = tape.record(muse);

  writer.say(MOON);
  expect((await recorded.ask.fact(SPACE)).cost.usd).toBe(ONE);
  expect((await recorded.ask.fact(SPACE)).cost.usd).toBe(0);

  const costs = createMemoryCosts();
  const later = createTape(save(tape)).record(muse, { costs });

  expect(await later.ask.fact(SPACE)).toMatchObject({
    status: "done",
    cost: { usd: 0 },
  });
  expect(await costs.read({ days: 2 })).toMatchObject([{ micro: 0 }]);
  expect(writer.asked).toHaveLength(1);
});

test("a question that is not on it says so, and asks nobody", async () => {
  const { muse, writer } = createWorld();

  expect(await createTape().play(muse).ask.fact(SPACE)).toMatchObject({
    status: "unavailable",
    cost: { usd: 0 },
    attempts: [
      { model: "writer", because: "broken", code: "not on the tape" },
      { model: "backup", because: "broken", code: "not on the tape" },
    ],
  });
  expect(writer.asked).toEqual([]);
});

test("a model without a price can be played where there is a limit, because a tape costs nothing", async () => {
  const price = { price: null };
  const free = createMockModel(price);
  const large = createMockEmbedder(price);

  const muse = new Muse({
    models: { writer: free.model, large: large.model },
    prompts: {
      title: prompt({
        input: z.string(),
        output: z.string(),
        models: ["writer"],
        maxTokens: 10,
        write: (text) => text,
      }),
    },
  });

  const tape = createTape();
  const recorded = tape.record(muse);

  free.say("Moon");
  await recorded.ask.title("a text");
  await recorded.embed(["a text"], { models: ["large"] });

  const limited = tape.play(muse).budget({ usd: 0.01 });

  expect((await limited.ask.title("a text")).status).toBe("done");
  expect((await limited.embed(["a text"], { models: ["large"] })).status).toBe(
    "done",
  );

  // Whoever records asks for real, and there nobody knows what it costs.
  const real = createTape().record(muse).budget({ usd: 0.01 });

  expect((await real.ask.title("a text")).status).toBe("too expensive");
});

test("whatever a model did is on it, and a busy provider is not", async () => {
  const { backup, muse, writer } = createWorld();
  const tape = createTape();
  const { ask } = tape.record(muse);

  writer.fail("too busy");
  backup.fail("refused");
  expect((await ask.fact(SPACE)).status).toBe("refused");

  expect(tape.lines()).toMatchObject([
    { prompt: "fact", model: "backup", said: { status: "refused" } },
  ]);

  // The one who was busy may have time now.
  writer.say(MOON);
  expect(await ask.fact(SPACE)).toMatchObject({ model: "writer" });
  expect(tape.lines()).toHaveLength(2);
});

test("no text of a question is on it", async () => {
  const { muse, writer } = createWorld();
  const tape = createTape();

  writer.say(MOON);
  await tape.record(muse).ask.fact({ topic: "a secret" });

  expect(JSON.stringify(tape.lines())).not.toContain("secret");
});

test("somebody who watches sees it grow", async () => {
  const { muse, writer } = createWorld();
  const tape = createTape();

  writer.say(MOON);
  await tape.record(muse).ask.fact(SPACE);

  const run = tape.play(muse).stream.fact(SPACE);
  const seen: unknown[] = [];

  run.subscribe(() => seen.push(run.get()));
  expect((await run.answer).status).toBe("done");
  expect(seen).toContainEqual(
    expect.objectContaining({ partial: { title: "Moon" } }),
  );
});

test("a question is another one with another model, limit, text or tool", async () => {
  const create = (more: { maxTokens?: number; word?: string }) => {
    const { maxTokens = 100, word = "fact" } = more;

    return new Muse({
      models: { small: createMockModel().model, big: createMockModel().model },
      prompts: {
        fact: prompt({
          input: z.string(),
          output: z.string(),
          models: ["small", "big"],
          maxTokens,
          write: (topic) => `One ${word} about ${topic}`,
        }),
      },
    });
  };

  const tape = createTape();
  const muse = create({});
  const writer = createMockModel();

  writer.say("It drifts away.");

  const recorded = tape.record(
    new Muse({ ...muse, models: { ...muse.models, small: writer.model } }),
  );

  await recorded.ask.fact("space");

  const play = async (one: ReturnType<typeof create>, topic: string) =>
    (await tape.play(one).ask.fact(topic)).status;

  expect(await play(muse, "space")).toBe("done");
  expect(await play(muse, "moss")).toBe("unavailable");
  expect(await play(create({ maxTokens: 99 }), "space")).toBe("unavailable");
  expect(await play(create({ word: "joke" }), "space")).toBe("unavailable");
});

test("tools run again, and a tape that ends in the middle goes on with the real model", async () => {
  const writer = createMockModel();
  let degrees = 5;

  const create = (about: string) =>
    new Muse({
      models: { writer: writer.model },
      prompts: {
        outfit: prompt({
          input: z.string(),
          output: z.object({ wear: z.string() }),
          models: ["writer"],
          maxTokens: 100,
          tools: {
            weather: tool({
              about,
              input: z.object({ city: z.string() }),
              run: () => ({ degrees }),
            }),
          },
          write: (city) => `What do I wear in ${city}?`,
        }),
      },
    });

  const muse = create("The weather");

  const tape = createTape();
  const recorded = tape.record(muse);

  writer.call("weather", { city: "Berlin" });
  writer.say({ wear: "a coat" });
  await recorded.ask.outfit("Berlin");
  expect(writer.asked).toHaveLength(2);

  const played = createTape(save(tape));

  expect(await played.play(muse).ask.outfit("Berlin")).toMatchObject({
    data: { wear: "a coat" },
    attempts: [{ tools: [{ tool: "weather", status: "ran" }] }],
  });

  const other = played.play(create("The weather of today"));

  expect((await other.ask.outfit("Berlin")).status).toBe("unavailable");

  // The model has never seen this weather, so what it says about the other one is no answer.
  degrees = 30;
  expect(await played.play(muse).ask.outfit("Berlin")).toMatchObject({
    status: "unavailable",
  });

  writer.say({ wear: "shorts" });
  expect(await played.record(muse).ask.outfit("Berlin")).toMatchObject({
    data: { wear: "shorts" },
  });
  expect(writer.asked).toHaveLength(3);
});

test("vectors are on it, too", async () => {
  const small = createMockEmbedder();
  const muse = new Muse({ models: { small: small.model }, prompts: {} });
  const tape = createTape();
  const texts = ["The moon drifts away", "Bees dance"];
  const options: { models: ["small"] } = { models: ["small"] };

  const first = await tape.record(muse).embed(texts, options);
  const played = createTape(save(tape)).play(muse);

  expect(await played.embed(texts, options)).toMatchObject({
    status: "done",
    data: first.status === "done" ? first.data : [],
  });
  expect(await played.embed(["Moss"], options)).toMatchObject({
    status: "unavailable",
  });
  expect(small.asked).toHaveLength(1);

  // Nothing was said about these, so nothing is kept.
  small.fail("too busy");
  await tape.record(muse).embed(["Moss"], options);
  expect(tape.lines()).toMatchObject([{ prompt: "embed", model: "small" }]);
});

test("the order is always the same, and what nobody asks any more can go", async () => {
  const { muse, writer } = createWorld();
  const topics = ["space", "moss", "bees"];

  const record = async (list: string[]) => {
    const tape = createTape();

    for (const topic of list) {
      writer.say(MOON);
      await tape.record(muse).ask.fact({ topic });
    }

    return tape;
  };

  const tape = await record(topics);

  expect((await record([...topics].reverse())).lines()).toEqual(tape.lines());

  const later = createTape(save(tape));

  expect(later.used()).toEqual([]);
  await later.play(muse).ask.fact(SPACE);
  expect(later.used()).toHaveLength(1);
  expect(later.lines()).toEqual(tape.lines());
});

test.each([
  {},
  "tape",
  [1],
  [{ question: "9f2c" }],
  [{ question: "9f2c", prompt: "fact", model: "writer", said: { status: 1 } }],
])("%j is no tape", (lines) => {
  expect(() => createTape(lines)).toThrow(TypeError);
});
