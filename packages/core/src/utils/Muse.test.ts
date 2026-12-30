import type { Duration } from "@priemskiyyy/noon";
import { like } from "src/laws/like.fixture";
import { createMockModel } from "src/mock/createMockModel";
import type { Models } from "src/types/Models";
import type { Price } from "src/types/Price";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { expect, test } from "vitest";
import { z } from "zod";

const { model: writer } = createMockModel();
const models: ["writer"] = ["writer"];

const fact = {
  models,
  input: z.string(),
  output: z.object({ title: z.string() }),
  maxTokens: 100,
  write: (topic: string) => topic,
};

const refused = (code: string, message: string): unknown =>
  expect.objectContaining({
    name: "MuseError",
    code,
    message: like(message),
  });

test("a prompt that asks a model nobody knows is refused before it costs something", () => {
  // Whoever reads the names from a file has no types that say it.
  const models: Models = { other: writer };

  expect(() => new Muse({ models, prompts: { fact: prompt(fact) } })).toThrow(
    refused("bad prompt", '"fact" asks the model "writer"'),
  );
});

test("a model is found by its own name and not by one that every object has", () => {
  const models: Models = {};

  expect(
    () =>
      new Muse({
        models,
        prompts: { fact: prompt({ ...fact, models: ["toString"] }) },
      }),
  ).toThrow(refused("bad prompt", '"toString"'));
});

test.each(["then", "toJSON"])(
  "a prompt cannot be called `%s`, because JavaScript would ask it by itself",
  (name) => {
    expect(
      () => new Muse({ models: { writer }, prompts: { [name]: prompt(fact) } }),
    ).toThrow(refused("bad prompt", `"${name}" has the name of a function`));
  },
);

test("a prompt has no colon in its name, or it could get the kept answer of another", () => {
  expect(
    () =>
      new Muse({ models: { writer }, prompts: { "mail:reply": prompt(fact) } }),
  ).toThrow(refused("bad prompt", '"mail:reply" has a ":" in its name'));
});

type Change = {
  maxTokens?: number;
  repair?: number;
  most?: { usd: number };
  timeout?: Duration;
  mustLookUp?: boolean;
};

test.each<[Change, string]>([
  [{ maxTokens: 0 }, "maxTokens"],
  [{ maxTokens: 1.5 }, "maxTokens"],
  [{ maxTokens: NaN }, "maxTokens"],
  [{ repair: -1 }, "repair: -1"],
  [{ repair: Infinity }, "repair: Infinity"],
  [{ most: { usd: NaN } }, "usd: NaN"],
  [{ most: { usd: -1 } }, "usd: -1"],
  // It has no tools, so no answer would ever count.
  [{ mustLookUp: true }, "mustLookUp"],
  [{ timeout: "0s" }, 'timeout: "0s"'],
  [{ timeout: "-1s" }, 'timeout: "-1s"'],
  [{ timeout: "30d" }, 'timeout: "30d"'],
])("%j is refused, and it says why", (change, message) => {
  expect(
    () =>
      new Muse({
        models: { writer },
        prompts: { fact: prompt({ ...fact, ...change }) },
      }),
  ).toThrow(refused("bad prompt", message));
});

test("an output that no model can be told is refused", () => {
  const output = z.object({ day: z.date() });

  expect(
    () =>
      new Muse({
        models: { writer },
        prompts: { fact: prompt({ ...fact, output }) },
      }),
  ).toThrow(refused("bad prompt", "JSON Schema"));
});

test.each<Price>([
  { in: NaN, out: 1 },
  { in: 1, out: -1 },
  { in: 1, out: 1, image: Infinity },
  { in: 1, out: 1, cache: { read: -0.1, write: 1 } },
  { in: 1, out: 1, cache: { read: 0.1, write: NaN } },
])("a price that is none is refused: %j", (price) => {
  const { model } = createMockModel({ price });

  expect(() => new Muse({ models: { writer: model }, prompts: {} })).toThrow(
    refused("bad model", '"writer"'),
  );
});

test("half a price is none, also when it came from a file and no type has seen it", () => {
  const cache = { read: 0.1, write: 1 };

  const prices: Price[] = [
    { in: 1, out: 1 },
    { in: 1, out: 1 },
    { in: 1, out: 1, cache },
  ];

  Reflect.deleteProperty(prices[0] ?? {}, "in");
  Reflect.deleteProperty(prices[1] ?? {}, "out");
  Reflect.deleteProperty(cache, "write");

  for (const price of prices) {
    const { model } = createMockModel({ price });

    expect(() => new Muse({ models: { writer: model }, prompts: {} })).toThrow(
      refused("bad model", "undefined"),
    );
  }
});

test("the models and the prompts can be read again", () => {
  const prompts = { fact: prompt(fact) };
  const muse = new Muse({ models: { writer }, prompts });

  expect(muse.models.writer).toBe(writer);
  expect(muse.prompts).toBe(prompts);
});

test("a prompt gets what the schema makes of an input", async () => {
  const { model, asked, say } = createMockModel();

  const muse = new Muse({
    models: { writer: model },
    prompts: {
      fact: prompt({
        ...fact,
        input: z.object({
          topic: z.string().trim(),
          many: z.number().default(3),
        }),
        write: ({ many, topic }) => `${many} facts about ${topic}`,
      }),
    },
  });

  say({ title: "Moon" });
  await muse.ask.fact({ topic: " space " });

  expect(asked[0]?.say).toEqual([
    { type: "text", text: "3 facts about space" },
  ]);
});

test("next and repair of a prompt decide who is asked", async () => {
  const [first, second] = [createMockModel(), createMockModel()];

  const muse = new Muse({
    models: { first: first.model, second: second.model },
    prompts: {
      longer: prompt({
        ...fact,
        models: ["first", "second"],
        next: ["cut off"],
      }),
      never: prompt({
        ...fact,
        models: ["first", "second"],
        next: [],
        repair: 2,
      }),
    },
  });

  first.fail("cut off");
  second.say({ title: "Moon" });

  expect((await muse.ask.longer("space")).status).toBe("done");

  first.fail("refused");

  expect((await muse.ask.longer("space")).status).toBe("refused");

  first.fail("invalid");
  first.fail("garbled");
  first.fail("invalid");

  expect(await muse.ask.never("space")).toMatchObject({
    status: "invalid",
    attempts: [{}, {}, {}],
  });
  expect(second.asked).toHaveLength(1);
});

test("a repair that cannot be paid leaves the first answer, and the next model is asked", async () => {
  const dear = createMockModel({ price: { in: 0, out: 70 } });
  const cheap = createMockModel();

  const muse = new Muse({
    models: { dear: dear.model, cheap: cheap.model },
    prompts: {
      fact: prompt({
        ...fact,
        models: ["dear", "cheap"],
        most: { usd: 0.01 },
        repair: 1,
      }),
    },
  });

  dear.fail("invalid");
  cheap.say({ title: "Moon" });

  expect(await muse.ask.fact("space")).toMatchObject({
    status: "done",
    model: "cheap",
  });
  expect(dear.asked).toHaveLength(1);
});
