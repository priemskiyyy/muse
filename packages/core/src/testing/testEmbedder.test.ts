import { sleep } from "src/mock/internal/sleep";
import { createEmbedderScene } from "src/testing/createEmbedderScene.fixture";
import { findBrokenLaws } from "src/testing/findBrokenLaws.fixture";
import { testEmbedder } from "src/testing/testEmbedder";
import type { Embedder } from "src/types/Embedder";
import type { EmbedderSuite } from "src/types/EmbedderSuite";
import { expect, test } from "vitest";

testEmbedder({ name: "in memory", test, create: createEmbedderScene });

const change =
  (embed: (real: Embedder["embed"]) => Embedder["embed"]) =>
  (...scene: Parameters<EmbedderSuite["create"]>) => {
    const real = createEmbedderScene(...scene);

    return {
      ...real,
      model: { ...real.model, embed: embed(real.model.embed) },
    };
  };

testEmbedder({
  name: "slow to ask, as on a busy machine",
  test,
  create: change((embed) => async (question) => {
    await sleep(50);

    return embed(question);
  }),
});

/** Mistakes that somebody makes who writes an embedder. */
const MISTAKES: [string, EmbedderSuite["create"], RegExp][] = [
  [
    "the vectors come back in another order",
    change((embed) => async (question) => {
      const said = await embed(question);

      if (said.status !== "said") {
        return said;
      }

      return { ...said, vectors: [...said.vectors].reverse() };
    }),
    /in the same order/,
  ],
  [
    "it asks for each text",
    change((embed) => async (question) => {
      await embed(question);

      return embed(question);
    }),
    /for one request/,
  ],
  [
    "it tries again by itself",
    change((embed) => async (question) => {
      const said = await embed(question);

      if (said.status === "unavailable") {
        return embed(question);
      }

      return said;
    }),
    /"too busy"/,
  ],
  [
    "it does not say what it cost",
    change((embed) => async (question) => ({
      ...(await embed(question)),
      cost: { usd: 0, tokens: null },
    })),
    /with its cost/,
  ],
  [
    "a line that broke costs nothing",
    change((embed) => async (question) => {
      const said = await embed(question);

      if (said.status === "unavailable") {
        return { ...said, cost: { usd: 0, tokens: null } };
      }

      return said;
    }),
    /"offline"/,
  ],
  [
    "somebody else sets the price",
    (scene) => createEmbedderScene(scene, { price: { in: 2 } }),
    /gives the price/,
  ],
  [
    "it does not pass the signal on",
    change(
      (embed) =>
        ({ texts }) =>
          embed({ texts, signal: new AbortController().signal }),
    ),
    /a stop reaches/,
  ],
];

test.each(MISTAKES)("%s: a law notices", async (_, create, law) => {
  const broken = await findBrokenLaws((run) =>
    testEmbedder({ name: "wrong", test: run, create }),
  );

  expect(broken.join("\n")).toMatch(law);
});
