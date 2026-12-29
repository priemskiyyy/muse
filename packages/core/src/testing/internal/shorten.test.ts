import { shorten } from "src/testing/internal/shorten";
import type { Move } from "src/types/internal/Move";
import { expect, test } from "vitest";

const good: Move = { after: null, fail: null };
const refused: Move = { after: null, fail: "refused" };

/** Says what `explain` finds wrong with a history, and nothing when that is `null`. */
const createPlay =
  (explain: (history: Move[]) => string | null) => async (history: Move[]) => {
    const problem = explain(history);

    if (problem === null) {
      return null;
    }

    return { problem, history: history.map(({ fail }) => fail ?? "good") };
  };

const count = (history: Move[]) =>
  history.filter(({ fail }) => fail === "refused").length;

test("a problem with a number in it is the same with another number", async () => {
  const play = createPlay((history) => {
    if (count(history) === 0) {
      return null;
    }

    return `paid ${count(history)} times for nothing`;
  });

  expect(
    await shorten(
      [good, refused, refused, good, refused],
      { problem: "paid 3 times for nothing", history: [] },
      play,
    ),
  ).toEqual({ problem: "paid 1 times for nothing", history: ["refused"] });
});

test("a smaller problem on the way does not take the place of this one", async () => {
  const play = createPlay((history) => {
    if (count(history) > 1) {
      return "money was lost";
    }

    if (history.length > 0) {
      return "a typo";
    }

    return null;
  });

  expect(
    await shorten(
      [good, refused, good, refused],
      { problem: "money was lost", history: [] },
      play,
    ),
  ).toEqual({ problem: "money was lost", history: ["refused", "refused"] });
});
