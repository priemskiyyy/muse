import { createWorld } from "src/laws/createWorld.fixture";
import { MOON } from "src/laws/MOON.fixture";
import { createMockEmbedder } from "src/mock/createMockEmbedder";
import { stress } from "src/testing/stress";
import { Muse } from "src/utils/Muse";
import { expect, test } from "vitest";

const { muse } = createWorld();
const good = { fact: MOON };

type App = typeof muse;

const write = async ({ ask }: App) => {
  const answer = await ask.fact({ topic: "space" });

  return answer.status;
};

test("a function that handles everything is not found out", async () => {
  expect(
    await stress({ muse, good, run: write, runs: 40, atOnce: 3, seed: 7 }),
  ).toEqual({ seed: 7, runs: 40, found: null });
});

test("it finds the shortest history, and the same one again", async () => {
  const run = async ({ ask }: App) => {
    const answer = await ask.fact({ topic: "space" });

    if (answer.status === "refused") {
      throw new Error("no fact");
    }
  };

  const first = await stress({ muse, good, run, seed: 1 });

  expect(first.found).toEqual({
    problem: "it threw no fact",
    history: ["fact asks writer: refused", "fact asks backup: refused"],
  });

  const again = await stress({ muse, good, run, seed: first.seed });

  expect(again).toEqual({ ...first, runs: 1 });
});

test("a shorter history ends in the same problem, and not in a smaller one", async () => {
  const run = async ({ ask }: App) => {
    const answer = await ask.fact({ topic: "space" });

    if (answer.status === "refused") {
      throw new Error("money was lost");
    }

    if (answer.attempts.length > 1) {
      throw new Error("a typo");
    }
  };

  const seeds = Array.from({ length: 60 }, (_, index) => index);

  const lost = await Promise.all(
    seeds.map(async (seed) => {
      const { found } = await stress({ muse, good, run, seed, runs: 1 });

      return found?.problem;
    }),
  );

  // Both of them come up, and the history of the large one always holds the small one, too.
  expect(new Set(lost)).toEqual(
    new Set([undefined, "it threw a typo", "it threw money was lost"]),
  );
});

test("a check looks at what came back, and at the money", async () => {
  const { found } = await stress({
    muse,
    good,
    atOnce: 2,
    run: write,
    check: ({ muse, results }) => {
      const dear = muse.diagnostics
        .get()
        .find(({ cost }) => (cost.usd ?? 0) > 0.0004);

      if (dear === undefined || results.length !== 2) {
        return null;
      }

      return `one ${dear.prompt} was paid twice`;
    },
  });

  expect(found?.problem).toBe("one fact was paid twice");
  expect(found?.history.length).toBeLessThanOrEqual(3);
});

test("a model that never answers is found, too", async () => {
  const { found } = await stress({
    muse,
    good,
    run: async ({ ask }) => {
      const { attempts } = await ask.fact({ topic: "space" });

      return attempts.some(
        (one) => one.status === "unavailable" && one.because === "too slow",
      );
    },
    check: ({ results }) => {
      if (results.includes(true)) {
        return "somebody waited";
      }

      return null;
    },
  });

  expect(found).toEqual({
    problem: "somebody waited",
    history: ["fact asks writer: silent"],
  });
});

test("a delay stays in the history when it matters", async () => {
  const order: string[] = [];
  let calls = 0;

  const { found } = await stress({
    muse,
    good,
    atOnce: 2,
    run: async ({ ask }) => {
      calls += 1;

      const name = calls % 2 === 1 ? "first" : "second";
      const { attempts, status } = await ask.fact({ topic: "space" });

      // Anything else takes fewer steps, and comes first without a delay.
      if (status === "done" && attempts.length === 1) {
        order.push(name);
      }
    },
    check: () => {
      const came = order.splice(0).join(" and then ");

      if (came === "second and then first") {
        return came;
      }

      return null;
    },
  });

  expect(found?.history[0]).toMatch(/a good answer, after \dms$/);
});

test("a history has only what an embedder can do wrong", async () => {
  const small = createMockEmbedder();
  const embedders = new Muse({ models: { small: small.model }, prompts: {} });

  const { found } = await stress({
    muse: embedders,
    good: {},
    run: async ({ embed }) => {
      const answer = await embed(["Moon"], { models: ["small"] });

      if (answer.status !== "done") {
        throw new Error("no vectors");
      }
    },
  });

  expect(found).toEqual({
    problem: "it threw no vectors",
    history: [
      expect.stringMatching(
        /^embed asks small: (?:too busy|offline|broken|silent)$/,
      ),
    ],
  });
  expect(small.asked).toEqual([]);
});

test.each([{ runs: 0 }, { atOnce: 0 }, { run: () => null }])(
  "whoever asks nobody has shown nothing: %o",
  async ({ atOnce = 1, run = write, runs = 3 }) => {
    const { found } = await stress({ muse, good, run, runs, atOnce });

    expect(found).toEqual({
      problem:
        "it asked nobody. Your function has to ask the `muse` that `run` gives it.",
      history: [],
    });
  },
);

test("a limit that no model fits in is no mistake of the function", async () => {
  const { muse: dear } = createWorld({ price: { in: 1, out: 4_000 } });
  const { found } = await stress({ muse: dear, good, run: write, runs: 3 });

  expect(found).toEqual({
    problem:
      'no model was asked for "fact", because one answer may cost more than its `most`. Allow more, or lower `maxTokens`.',
    history: [],
  });
});
