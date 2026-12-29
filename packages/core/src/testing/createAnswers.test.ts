import { MOON } from "src/laws/MOON.fixture";
import { createAnswers } from "src/testing/createAnswers";
import { expect, test } from "vitest";

test("there is one of every kind, under its own name", () => {
  const answers = createAnswers(MOON);

  for (const [name, answer] of Object.entries(answers)) {
    expect(answer.status).toBe(name);
  }

  expect(answers.done.data).toBe(MOON);
  expect(answers.done.cost).not.toBe(answers.refused.cost);
});
