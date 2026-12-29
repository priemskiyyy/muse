import { openShop } from "src/testing/openShop.fixture";
import { expect, test } from "vitest";

const good = { fact: { text: "It drifts away." } };

type Shop = ReturnType<typeof openShop>["muse"];

const writeFact = async ({ ask }: Shop) => {
  const answer = await ask.fact({ topic: "space" });

  if (answer.status !== "done") {
    return null;
  }

  return answer.data.text;
};

/** It believes that a model never refuses. */
const readFact = async ({ ask }: Shop) => {
  const answer = await ask.fact({ topic: "space" });

  if (answer.status === "refused") {
    throw new Error("no fact");
  }

  return null;
};

test("a run that handles everything is fine", async () => {
  const { type, writer } = openShop({ good, runs: { writeFact } });

  expect(await type("attack")).toEqual([
    "Whatever a model does wrong, nothing throws.",
    "ends with 0",
  ]);
  expect(await type("stress", "--times", "20")).toEqual([
    "writeFact: 20 histories, and nothing went wrong.",
    "ends with 0",
  ]);
  expect(writer.asked).toEqual([]);
});

test("a run that forgets an answer is named, with what the model did", async () => {
  const { type } = openShop({ good, runs: { writeFact, readFact } });

  expect(await type("attack")).toEqual([
    "readFact: the first model: refused: it threw no fact",
    "readFact: every model: refused: it threw no fact",
    "ends with 1",
  ]);
  expect((await type("attack", "writeFact")).at(-1)).toBe("ends with 0");
});

test("the shortest history that breaks it can be played again", async () => {
  const { type } = openShop({ good, runs: { readFact } });
  const lines = await type("stress", "--seed", "700", "--at-once", "2");
  const [, again = ""] = /again: muse (.*)$/m.exec(lines.join("\n")) ?? [];

  expect(lines).toContain("readFact: it threw no fact");
  expect(lines).toContain("  fact asks writer: refused");
  expect(again).toMatch(/^stress readFact --seed 7\d\d --at-once 2$/);
  expect(lines.at(-1)).toBe("ends with 1");
  expect(await type(...again.split(" "))).toEqual(lines);
});

test("without runs it says how to write them", async () => {
  expect(await openShop().type("attack")).toEqual([
    "! muse: the config has no `runs`. Write the functions there that ask your prompts: config({ muse, runs: { writeFact } }).",
    "ends with 2",
  ]);
  expect(await openShop({ runs: { writeFact } }).type("stress", "x")).toEqual([
    '! muse: there is no run "x". There is writeFact.',
    "ends with 2",
  ]);
});

test("a prompt without a good answer says which one", async () => {
  const [said, end] = await openShop({ runs: { writeFact } }).type("attack");

  expect(said).toContain('Your function asks "fact", and `good` does not say');
  expect(end).toBe("ends with 2");
});
