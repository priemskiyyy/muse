import { prompts } from "src/laws/prompts.fixture";
import { createBudget, Muse } from "src/index";
import type { CostLine, Costs } from "src/index";
import { createMemoryCosts, createMockModel } from "src/mock";
import {
  compareEvaluations,
  createTape,
  evaluate,
  guessLanguage,
  testCosts,
} from "src/testing";
import type { EvaluationChange, Measure } from "src/testing";
import { test } from "vitest";
import { test as nodeTest } from "node:test";

const { model } = createMockModel();

const muse = new Muse({
  models: { writer: model, backup: model },
  prompts,
  costs: createMemoryCosts(),
  budget: createBudget({ usd: 1 }),
});

const examples = [{ topic: "space" }];
const most = { usd: 1 };

type App = typeof muse.prompts;

const isShort: Measure<App, "fact"> = ({ data, input }) =>
  data.text.length < input.topic.length;

const { answers, report } = await evaluate({
  muse,
  prompt: "fact",
  examples,
  measures: {
    isShort,
    german: ({ data }) => guessLanguage(data.title) === "de",
    judged: async ({ ask, data }) => {
      const answer = await ask.cut(data.text);

      if (answer.status !== "done") {
        return null;
      }

      return answer.data === "keep";
    },
  },
  most,
});

for (const { answer, input } of answers) {
  input.topic.trim();

  if (answer.status === "done") {
    answer.data.title.trim();
  }

  // @ts-expect-error nobody has given a signal
  if (answer.status === "stopped") {
    continue;
  }
}

/** A new verdict has to be handled everywhere. */
export const isBad: { [Is in EvaluationChange["is"]]: boolean } = {
  better: false,
  same: false,
  worse: true,
  unknown: true,
};

compareEvaluations(report, report).map(({ is }) => isBad[is]);

const tape = createTape();

// The same `Muse` comes out, so whatever takes yours takes this one.
export const recorded: typeof muse = tape.record(muse);
export const played: typeof muse = tape.play(muse, { timeout: "20ms" });

for (const runner of [test, nodeTest]) {
  testCosts({
    name: "memory",
    test: runner,
    open: () => createMemoryCosts(),
    write: async ({ day, micro }) => [day, micro],
  });
}

export const costs: Costs | null = muse.costs;

const spent = {
  prompt: "fact",
  model: "writer",
  attempts: 1,
  micro: 300,
  unknown: 0,
};

export const line: CostLine = { ...spent, day: "2026-12-28" };
// @ts-expect-error a day is written as `2026-12-28`
export const wrong: CostLine = { ...spent, day: "28.12.2026" };

// @ts-expect-error nobody knows then whether `days` does something
testCosts({ name: "memory", test, open: () => createMemoryCosts() });

// @ts-expect-error nobody has said how much it may cost
await evaluate({ muse, prompt: "fact", examples });

// @ts-expect-error there is no such prompt
await evaluate({ muse, prompt: "poem", examples, most });

// @ts-expect-error a fact has a topic
await evaluate({ muse, prompt: "fact", examples: [{ about: "x" }], most });

await evaluate({
  muse,
  prompt: "fact",
  examples,
  // @ts-expect-error a score is not a word
  measures: { short: () => "yes" },
  most,
});

await evaluate({
  muse,
  prompt: "fact",
  examples,
  // @ts-expect-error a fact has no author
  measures: { short: ({ data }) => data.author === "me" },
  most,
});

// @ts-expect-error a budget says how it is spent, and `muse.budget()` takes dollars
new Muse({ models: { writer: model }, prompts: {}, budget: { usd: 1 } });

// @ts-expect-error a store is no place for costs
new Muse({ models: { writer: model }, prompts: {}, costs: { take: null } });
