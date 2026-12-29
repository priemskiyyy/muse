import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { createMockEmbedder } from "src/mock/createMockEmbedder";
import { attack } from "src/testing/attack";
import { FAILURES } from "src/mock/internal/FAILURES";
import { Muse } from "src/utils/Muse";
import { expect, test } from "vitest";

const { muse } = createWorld();
const good = { fact: MOON };

type App = typeof muse;

test("a function that handles everything has no problem", async () => {
  const problems = await attack({
    muse,
    good,
    run: async ({ ask }) => {
      const answer = await ask.fact({ topic: "space" });

      if (answer.status === "done") {
        return answer.data.text;
      }

      return "No fact today";
    },
  });

  expect(problems).toEqual([]);
});

test("a function that believes in good answers fails where every model does", async () => {
  const run = async ({ ask }: App) => {
    const answer = await ask.fact({ topic: "space" });

    if (answer.status !== "done") {
      throw new Error("no fact");
    }

    return answer.data;
  };

  const problems = await attack({ muse, good, run });

  // Only a cut off answer does not go to the second model, and after one that lied about its price nothing is left.
  expect(problems).toEqual([
    "the first model: cut off: it threw no fact",
    "the first model: dearer than it said: it threw no fact",
    ...FAILURES.map((how) => `every model: ${how}: it threw no fact`),
  ]);
});

const askFact = ({ ask }: Pick<App, "ask">) => ask.fact({ topic: "space" });

test("a second model that nobody could pay after a silent one is found, and once", async () => {
  // Enough for the worst price of one, and not for both.
  const poor = new Muse({
    models: muse.models,
    prompts: { fact: { ...muse.prompts.fact, most: { usd: 0.0015 } } },
  });

  const problems = await attack({
    muse: poor,
    good,
    run: ({ ask }) => ask.fact({ topic: "space" }),
  });

  expect(problems).toEqual([
    "fact: `most` is not enough to ask backup when writer breaks. Nobody knows then what writer has cost, so its worst price counts. Allow more than the worst prices of all models together, which `muse.quote.fact` says, or lower `maxTokens`.",
  ]);
  expect(await attack({ muse, good, run: askFact })).toEqual([]);
});

test("a function that never comes back is found", async () => {
  const problems = await attack({
    muse,
    good,
    patience: "200ms",
    run: async ({ ask }) => {
      const answer = await ask.fact({ topic: "space" });

      if (answer.status === "refused") {
        await new Promise(() => {});
      }
    },
  });

  expect(problems).toEqual([
    "every model: refused: it still waits after 200ms",
  ]);
});

test("whatever is thrown is told in words", async () => {
  const problems = await attack({
    muse,
    good,
    run: () => Promise.reject("a word"),
  });

  expect(problems[0]).toBe("nothing goes wrong: it threw a word");
});

test("a missing good answer is a mistake in the test, and it says so", async () => {
  await expect(
    attack({ muse, good, run: ({ ask }) => ask.cut("scene") }),
  ).rejects.toThrow('asks "cut", and `good` does not say');
});

test("a patience that is none is refused", async () => {
  await expect(
    attack({ muse, good, patience: "0s", run: () => null }),
  ).rejects.toThrow('"0s" is not a duration');
});

test("a function that asks another muse is found, because then nothing was attacked", async () => {
  const other = createWorld();

  other.writer.say(MOON);
  expect(
    await attack({ muse, good, run: () => askFact(other.muse) }),
  ).toContain(
    "nothing goes wrong: it asked nobody. Your function has to ask the `muse` that `run` gives it.",
  );
  expect(await attack({ muse, good, run: () => {} })).toHaveLength(1);
});

test("a limit that no model fits in is found, and is no mistake of the function", async () => {
  const dear = createWorld({ price: { in: 1, out: 4_000 } });
  const free = createWorld({ price: null });

  expect(await attack({ muse: dear.muse, good, run: askFact })).toEqual([
    'nothing goes wrong: no model was asked for "fact", because one answer may cost more than its `most`. Allow more, or lower `maxTokens`.',
  ]);
  expect(await attack({ muse: free.muse, good, run: askFact })).toEqual([
    'nothing goes wrong: no model was asked for "fact", because there is a limit, and nobody knows what it costs. Give the model a `price`.',
  ]);
  expect(
    await attack({
      muse,
      good,
      run: (one) => askFact(one.budget({ usd: 0.000001 })),
    }),
  ).toEqual([
    'nothing goes wrong: no model was asked for "fact", because one answer may cost more than the budget has. Give your function a larger one.',
  ]);
});

test("whoever leaves before anybody was asked has tested nothing", async () => {
  expect(
    await attack({
      muse,
      good,
      run: async ({ ask }) => {
        const stop = new AbortController();

        stop.abort();
        await ask.fact({ topic: "space" }, { signal: stop.signal });
      },
    }),
  ).toEqual([
    'nothing goes wrong: no model was asked, because "fact" was `stopped` before.',
  ]);
});

test("what makes vectors breaks, too", async () => {
  const embedders = new Muse({
    models: {
      small: createMockEmbedder().model,
      large: createMockEmbedder().model,
    },
    prompts: {},
  });

  const problems = await attack({
    muse: embedders,
    good: {},
    run: async ({ embed }) => {
      const answer = await embed(["Moon"], { models: ["small", "large"] });

      if (answer.status !== "done") {
        throw new Error("no vectors");
      }
    },
  });

  // The large one steps in for the small one, and an embedder has only four ways to fail.
  expect(problems).toEqual([
    "every model: too busy: it threw no vectors",
    "every model: offline: it threw no vectors",
    "every model: broken: it threw no vectors",
    "every model: silent: it threw no vectors",
  ]);
});
