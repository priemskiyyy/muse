import type { Answer } from "@priemskiyyy/muse";
import { describeAnswer } from "src/utils/internal/describeAnswer";
import { expect, test } from "vitest";

const cost = { usd: null, tokens: null };

test("it says what the provider calls the trouble, and that nobody knows the cost", () => {
  const answer: Answer<unknown> = {
    status: "unavailable",
    because: "broken",
    again: { in: "1h" },
    cost,
    attempts: [
      {
        model: "writer",
        status: "unavailable",
        because: "broken",
        code: "401",
        cost,
        took: 1234,
      },
    ],
  };

  expect(describeAnswer(answer)).toEqual([
    "  broken, try again in 1h",
    "unavailable, for unknown",
    "  writer  unavailable, broken (401)  unknown  1.2 s",
  ]);
});
