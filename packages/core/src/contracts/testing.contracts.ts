import { prompts } from "src/laws/prompts.fixture";
import { createMockModel } from "src/mock";
import type { Failure } from "src/mock";
import { createBudget, Muse } from "src/index";
import {
  attack,
  createAnswers,
  createTestMuse,
  stress,
  testBudget,
  testModel,
  testStore,
} from "src/testing";
import type { ModelScene, ModelSuite, StoreSuite } from "src/testing";
import { test } from "vitest";
import { test as nodeTest } from "node:test";

declare const suite: Omit<StoreSuite, "test">;
declare const modelSuite: Omit<ModelSuite, "test">;

const { model } = createMockModel();
const muse = new Muse({ models: { writer: model, backup: model }, prompts });
const mock = createTestMuse(muse, { timeout: "1ms" });
const good = { fact: { title: "Moon", text: "It drifts away." } };

type App = typeof muse;

const write = async ({ ask }: App) => {
  const answer = await ask.fact({ topic: "space" });

  if (answer.status === "done") {
    return answer.data.text;
  }

  return null;
};

mock.say.fact({ title: "Moon", text: "It drifts away." }, { after: "1ms" });
mock.say.fact(({ say }) => ({ title: "", text: JSON.stringify(say) }));
mock.models.writer.say(({ maxTokens }) => ({ maxTokens }));
mock.say.cut("keep");
mock.models.backup.fail("refused", { after: "10ms" });
mock.models.backup.say({ title: "Moon" }, { pause: "10ms" });
await write(mock.muse);
await attack({ muse, good, run: write });
await attack({ muse, good, run: ({ ask }) => ask.fact({ topic: "a" }) });

await stress({
  muse,
  good,
  run: write,
  check: ({ results }) => {
    if (results.every((text) => text === null || text.length < 41)) {
      return null;
    }

    return "It is too long";
  },
});

const answers = createAnswers({ title: "Moon" });

answers.running.until.getTime();
answers["cut off"].cost.usd?.toFixed();
answers.done.data.title.trim();

for (const runner of [test, nodeTest]) {
  testStore({ ...suite, test: runner });
}

testBudget({ name: "memory", test, create: createBudget });
testModel({ ...modelSuite, test });

/** A new way to fail has to be handled everywhere. */
export const isPaid: { [How in Failure]: boolean } = {
  invalid: true,
  garbled: true,
  refused: true,
  "cut off": true,
  "too busy": false,
  offline: false,
  broken: false,
  "wrong tool": true,
  silent: true,
  throws: false,
  "dearer than it said": true,
};

export const isLoud: { [Does in ModelScene["does"]]: boolean } = {
  said: true,
  called: true,
  garbled: true,
  refused: true,
  "cut off": true,
  "too busy": true,
  offline: true,
  broken: true,
  silent: false,
};

// @ts-expect-error a function has to write a whole one, too
mock.say.fact(() => ({ title: "Moon" }));

// @ts-expect-error nothing is written piece by piece when a model breaks
mock.models.backup.fail("offline", { pause: "10ms" });

// @ts-expect-error a fact has a text
mock.say.fact({ title: "Moon" });

// @ts-expect-error there is no such word
mock.say.cut("maybe");

// @ts-expect-error there is no such prompt
mock.say.poem("Moon");

// @ts-expect-error there is no such model
mock.models.editor.fail("refused");

// @ts-expect-error there is no such failure
mock.models.backup.fail("tired");

// @ts-expect-error a good answer has to fit
await attack({ muse, good: { fact: { title: "Moon" } }, run: write });

// @ts-expect-error there is no such prompt
await attack({ muse, good: { poem: "Moon" }, run: write });

// @ts-expect-error there is no such answer
export const tired = answers.tired;
