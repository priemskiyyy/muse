import { sleep } from "src/mock/internal/sleep";
import { createScene } from "src/testing/createScene.fixture";
import { findBrokenLaws } from "src/testing/findBrokenLaws.fixture";
import { testModel } from "src/testing/testModel";
import type { Model } from "src/types/Model";
import type { ModelSuite } from "src/types/ModelSuite";
import { expect, test } from "vitest";

testModel({ name: "in memory", test, create: createScene });

const change =
  (ask: (real: Model["ask"]) => Model["ask"]): ModelSuite["create"] =>
  (...scene) => {
    const real = createScene(...scene);

    return { ...real, model: { ...real.model, ask: ask(real.model.ask) } };
  };

testModel({
  name: "slow to ask, as on a busy machine",
  test,
  create: change((ask) => async (question) => {
    await sleep(50);

    return ask(question);
  }),
});

/** Mistakes that somebody makes who writes an adapter. */
const MISTAKES: [string, ModelSuite["create"], RegExp][] = [
  [
    "a refusal looks like garbage",
    change((ask) => async (question) => {
      const said = await ask(question);

      if (said.status === "refused") {
        return { ...said, status: "garbled" };
      }

      return said;
    }),
    /does "refused"/,
  ],
  [
    "it tries again by itself",
    change((ask) => async (question) => {
      const said = await ask(question);

      if (said.status === "unavailable") {
        return ask(question);
      }

      return said;
    }),
    /does "too busy"/,
  ],
  [
    "what nobody knows costs nothing",
    change((ask) => async (question) => {
      const said = await ask(question);
      const usd = said.status === "garbled" ? 0 : said.cost.usd;

      return { ...said, cost: { ...said.cost, usd } };
    }),
    /does "garbled"/,
  ],
  [
    "somebody else sets the price",
    (scene) => createScene(scene, { price: { in: 2, out: 2 } }),
    /gives the price/,
  ],
  [
    "nobody can watch",
    change(
      (ask) =>
        ({ partial: _, ...question }) =>
          ask(question),
    ),
    /whoever watches sees it grow/,
  ],
  [
    "a refusal is not told to somebody who watches",
    change((ask) => async (question) => {
      const said = await ask(question);

      if (said.status === "refused" && question.partial !== undefined) {
        return { ...said, status: "garbled" };
      }

      return said;
    }),
    /one that fails hears the same/,
  ],
  [
    "a picture breaks it",
    change((ask) => async (question) => {
      if (question.say.some(({ type }) => type === "image")) {
        throw new Error("no pictures");
      }

      return ask(question);
    }),
    /all of the question/,
  ],
  [
    "pictures are left away",
    change(
      (ask) => (question) =>
        ask({
          ...question,
          say: question.say.filter(({ type }) => type === "text"),
        }),
    ),
    /all of the question/,
  ],
  [
    "the model may write as much as it likes",
    change((ask) => (question) => ask({ ...question, maxTokens: 64_000 })),
    /all of the question/,
  ],
  [
    "nobody tells the model how to answer",
    change((ask) => (question) => ask({ ...question, json: {} })),
    /all of the question/,
  ],
  [
    "the text is left away when somebody watches",
    change((ask) => (question) => {
      if (question.partial === undefined) {
        return ask(question);
      }

      return ask({
        ...question,
        say: question.say.filter(({ type }) => type === "image"),
      });
    }),
    /all of the question/,
  ],
  [
    "a line that broke costs nothing",
    change((ask) => async (question) => {
      const said = await ask(question);

      if (said.status !== "unavailable") {
        return said;
      }

      return { ...said, cost: { usd: 0, tokens: null } };
    }),
    /does "offline"/,
  ],
  [
    "the provider never hears of a stop",
    change(
      (ask) => (question) =>
        ask({ ...question, signal: new AbortController().signal }),
    ),
    /a stop reaches/,
  ],
  [
    "a call of a tool is no answer",
    change((ask) => async (question) => {
      const said = await ask(question);

      if (said.status === "called") {
        return { status: "garbled", cost: said.cost };
      }

      return said;
    }),
    /calls a tool/,
  ],
  [
    "the results of the tools are lost",
    change((ask) => async ({ tools, ...question }) => {
      if (tools === undefined) {
        return ask(question);
      }

      return ask({ ...question, tools: { ...tools, rounds: [] } });
    }),
    /calls a tool/,
  ],
  [
    "it asks again for the whole answer",
    change((ask) => async ({ partial, ...question }) => {
      if (partial !== undefined) {
        await ask({ ...question, partial });
      }

      return ask(question);
    }),
    /for one request/,
  ],
];

test("an adapter without tools is not asked for them", async () => {
  const broken = await findBrokenLaws((test) =>
    testModel({
      name: "plain",
      test,
      create: (scene, options) => {
        const real = createScene(scene, options);
        const { ask, price } = real.model;

        if (scene.does === "called") {
          throw new Error("this provider has no tools");
        }

        return { ...real, model: { ask, price } };
      },
    }),
  );

  expect(broken).toEqual([]);
});

test.concurrent.each(MISTAKES)(
  "it finds an adapter where %s",
  async (_, create, law) => {
    const broken = await findBrokenLaws((test) =>
      testModel({ name: "bad", test, create }),
    );

    expect(broken).toContainEqual(expect.stringMatching(law));
  },
);
