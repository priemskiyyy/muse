import { MOON } from "src/laws/MOON.fixture";
import { prompts } from "src/laws/prompts.fixture";
import { createMockEmbedder } from "src/mock/createMockEmbedder";
import { createMockModel } from "src/mock/createMockModel";
import { attack } from "src/testing/attack";
import { createTestMuse } from "src/testing/createTestMuse";
import type { Models } from "src/types/Models";
import type { Prompts } from "src/types/Prompts";
import { findRepeats } from "src/utils/findRepeats";
import { Muse } from "src/utils/Muse";
import { expect, test } from "vitest";

// Texts become vectors by the same rules as a question gets its answer: the same limits, the same second model, and the same bill.

const TEXTS = ["The moon drifts away", "Bees dance", "The moon drifts"];

const createWorld = (price?: { in: number } | null) => {
  const how = price === undefined ? {} : { price };
  const small = createMockEmbedder(how);
  const large = createMockEmbedder(how);
  const writer = createMockModel();
  const backup = createMockModel();

  const muse = new Muse({
    models: {
      writer: writer.model,
      backup: backup.model,
      small: small.model,
      large: large.model,
    },
    prompts,
  });

  return { large, muse, small, writer };
};

test("each text gets its vector, and the repeat is found", async () => {
  const { muse, small } = createWorld();
  const answer = await muse.embed(TEXTS, { models: ["small", "large"] });

  expect(answer).toMatchObject({
    status: "done",
    model: "small",
    cost: { usd: 0.0003, tokens: { in: 300, out: 0 } },
    attempts: [{ model: "small", status: "said" }],
  });
  expect(small.asked).toEqual([TEXTS]);

  const vectors = answer.status === "done" ? answer.data : [];

  expect(findRepeats(vectors, { from: 0.8 })).toMatchObject([
    { index: 2, of: 0 },
  ]);
  expect(muse.diagnostics.get()).toMatchObject([
    { prompt: "embed", status: "done" },
  ]);
});

test("when the first one gives nothing, the second one makes all of them", async () => {
  const { large, muse, small } = createWorld();

  small.fail("offline");

  expect(await muse.embed(TEXTS, { models: ["small", "large"] })).toMatchObject(
    {
      status: "done",
      model: "large",
      cost: { usd: null },
      attempts: [
        { model: "small", status: "unavailable", because: "offline" },
        { model: "large", status: "said" },
      ],
    },
  );
  expect(large.asked).toEqual([TEXTS]);
});

test("nobody is asked for more than it may cost", async () => {
  const { muse, small } = createWorld({ in: 100 });
  const long = ["moon ".repeat(200)];

  // At least one byte for each token, so a thousand bytes are at most a tenth of a dollar.
  expect(
    await muse.embed(long, { models: ["small"], most: { usd: 0.01 } }),
  ).toMatchObject({ status: "too expensive", because: "most" });

  const poor = muse.budget({ usd: 0.01 });

  expect(await poor.embed(long, { models: ["small"] })).toMatchObject({
    status: "too expensive",
    because: "budget",
  });
  expect(small.asked).toEqual([]);

  const rich = muse.budget({ usd: 1 });

  expect(await rich.embed(long, { models: ["small"] })).toMatchObject({
    status: "done",
  });
  expect(rich.budget.spent()).toBeCloseTo(0.01, 9);
});

test("one whose price nobody knows is not asked where there is a limit", async () => {
  const { muse } = createWorld(null);
  const models: ["small"] = ["small"];

  expect(await muse.embed(TEXTS, { models, most: { usd: 1 } })).toMatchObject({
    status: "too expensive",
    because: "no price",
  });
  expect(await muse.embed(TEXTS, { models })).toMatchObject({
    status: "done",
    cost: { usd: null },
  });
});

test(
  "nobody waits for one that says nothing, and whoever leaves gets an answer",
  { timeout: 5_000 },
  async () => {
    const { muse, small } = createWorld();
    const stop = new AbortController();

    small.fail("silent");
    small.fail("silent");

    expect(
      await muse.embed(TEXTS, { models: ["small"], timeout: "5ms" }),
    ).toMatchObject({ status: "unavailable", because: "too slow" });

    const answer = muse.embed(TEXTS, {
      models: ["small"],
      signal: stop.signal,
    });

    await expect.poll(() => small.asked).toHaveLength(2);
    stop.abort();
    expect(await answer).toMatchObject({ status: "stopped" });
  },
);

test("whoever leaves stops the embedder", async () => {
  const stop = new AbortController();
  const signals: AbortSignal[] = [];

  const { embed } = new Muse({
    models: {
      small: {
        price: { in: 1 },
        embed: async ({ signal }) => {
          signals.push(signal);
          stop.abort();

          return new Promise(() => {});
        },
      },
    },
    prompts: {},
  });

  const { status } = await embed(TEXTS, {
    models: ["small"],
    signal: stop.signal,
  });

  expect(status).toBe("stopped");
  expect(signals.map(({ aborted }) => aborted)).toEqual([true]);
});

test("no texts cost nothing", async () => {
  const { muse, small } = createWorld();

  expect(await muse.embed([], { models: ["small"] })).toEqual({
    status: "done",
    data: [],
    model: "small",
    cost: { usd: 0, tokens: { in: 0, out: 0 } },
    attempts: [],
  });
  expect(small.asked).toEqual([]);
});

test.each([
  { name: "too few", vectors: [[1]] },
  { name: "an empty one", vectors: [[1], [], [1]] },
  { name: "no number", vectors: [[1], [Number.NaN], [1]] },
])(
  "vectors that nobody can put to the texts are none: $name",
  async ({ vectors }) => {
    const cost = { usd: 0.5, tokens: null };

    const muse = new Muse({
      models: {
        small: {
          price: { in: 1 },
          embed: async () => ({ status: "said", vectors, cost }),
        },
      },
      prompts: {},
    });

    expect(await muse.embed(TEXTS, { models: ["small"] })).toMatchObject({
      status: "unavailable",
      because: "broken",
      cost: { usd: 0.5 },
    });
  },
);

const LIST: unknown = JSON.parse('["moon", 1]');
const TEXT: unknown = JSON.parse('"moon"');

test.each([
  { name: "an empty text", texts: ["moon", " "], says: "1: It is empty" },
  { name: "a number", texts: LIST, says: "Give a list of texts" },
  { name: "no list", texts: TEXT, says: "Give a list of texts" },
])("$name is a mistake of yours", async ({ says, texts }) => {
  const { muse } = createWorld();

  // As somebody calls it who has no types.
  const embed: { embed(given: unknown, options: object): Promise<unknown> } =
    muse;

  await expect(embed.embed(texts, { models: ["small"] })).rejects.toThrow(says);
});

test("a prompt cannot ask an embedder, and texts cannot go to a writer", async () => {
  const small = createMockEmbedder().model;
  const writer = createMockModel().model;
  const models: Models = { small, writer };
  const wrong: Prompts = { fact: { ...prompts.cut, models: ["small"] } };

  expect(() => new Muse({ models, prompts: wrong })).toThrow(
    '"fact" asks the model "small", which is not in `models`, or is there for something else.',
  );

  const { embed } = new Muse({ models, prompts: {} });

  await expect(embed(TEXTS, { models: ["writer"] })).rejects.toThrow(
    '"embed" asks the model "writer"',
  );
});

test("a price that is none is refused for an embedder, too", () => {
  const { model } = createMockEmbedder({ price: { in: Number.NaN } });

  expect(() => new Muse({ models: { small: model }, prompts: {} })).toThrow(
    'the price of "small" has `in: NaN`',
  );
});

test("a test muse has a mock for every embedder, and an attack pays for none", async () => {
  const { muse, small, writer } = createWorld();
  const { models, muse: tested, say } = createTestMuse(muse);

  say.fact(MOON);
  models.small.fail("broken");

  expect((await tested.ask.fact({ topic: "x" })).status).toBe("done");
  expect(
    await tested.embed(TEXTS, { models: ["small", "large"] }),
  ).toMatchObject({ status: "done", model: "large" });
  expect(models.small.asked).toEqual([TEXTS]);

  await attack({
    muse: new Muse({
      models: { writer: writer.model, small: small.model },
      prompts: { cut: prompts.cut },
    }),
    good: { cut: "keep" },
    run: async ({ ask, embed }) => {
      await embed(TEXTS, { models: ["small"] });
      await ask.cut("scene");
    },
  });
  expect([...small.asked, ...writer.asked]).toEqual([]);
});

test("a failure that an embedder does not have is refused at once, also without a compiler", () => {
  const { fail } = createMockEmbedder();

  const run = () => {
    Reflect.apply(fail, null, ["refused"]);
  };

  expect(run).toThrow(
    '"refused" is no failure of a mock. There is too busy, offline, broken, silent.',
  );
});
