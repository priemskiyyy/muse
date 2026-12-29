import { compareEvaluations } from "src/testing/compareEvaluations";
import type { EvaluationReport } from "src/types/EvaluationReport";
import { expect, test } from "vitest";

const LAST: EvaluationReport = {
  answers: 20,
  done: 0.9,
  others: { refused: 2 },
  scores: { short: 0.8 },
  repeats: 0.1,
  usd: 0.001,
  took: 1_000,
};

const compare = (more: Partial<EvaluationReport>) =>
  Object.fromEntries(
    compareEvaluations(LAST, { ...LAST, ...more }).map(({ is, what }) => [
      what,
      is,
    ]),
  );

const SAME = {
  done: "same",
  short: "same",
  repeats: "same",
  usd: "same",
  took: "same",
};

test.each<[Partial<EvaluationReport>, { [what: string]: string }]>([
  [{}, {}],
  [{ done: 0.85 }, { done: "worse" }],
  [{ done: 0.86 }, {}],
  [{ done: 0.95 }, { done: "better" }],
  [{ scores: { short: 0.5 } }, { short: "worse" }],
  // More of the same is worse, and so is a higher price.
  [{ repeats: 0.2 }, { repeats: "worse" }],
  [{ repeats: 0 }, { repeats: "better" }],
  [{ usd: 0.0011 }, { usd: "worse" }],
  [{ usd: 0.00109 }, {}],
  [{ usd: 0.0005 }, { usd: "better" }],
  [{ took: 1_499 }, {}],
  [{ took: 1_500 }, { took: "worse" }],
  [{ took: 400 }, { took: "better" }],
  [{ usd: null }, { usd: "unknown" }],
  [{ scores: {} }, { short: "unknown" }],
  [{ scores: { short: 0.8, german: 1 } }, { german: "unknown" }],
])("%j since the last time", (more, changed) => {
  expect(compare(more)).toEqual({ ...SAME, ...changed });
});

test("a few milliseconds are no difference, whatever part of the time they are", () => {
  const fast = { ...LAST, took: 1 };

  const compareTime = (took: number) =>
    compareEvaluations(fast, { ...fast, took }).at(-1)?.is;

  expect([compareTime(3), compareTime(50), compareTime(51)]).toEqual([
    "same",
    "same",
    "worse",
  ]);
});

test("it says both numbers, and what was free may stay free", () => {
  const free = { ...LAST, usd: 0 };

  expect(compareEvaluations(LAST, { ...LAST, done: 0.5 })[0]).toEqual({
    what: "done",
    before: 0.9,
    after: 0.5,
    is: "worse",
  });
  expect(compareEvaluations(free, free)).toContainEqual({
    what: "usd",
    before: 0,
    after: 0,
    is: "same",
  });
  expect(compareEvaluations(free, LAST)).toContainEqual({
    what: "usd",
    before: 0,
    after: 0.001,
    is: "worse",
  });
});
