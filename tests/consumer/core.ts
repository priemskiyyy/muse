// What an app does with the published core, and what its tests do. Zod is lent to it by the workspace.
import assert from "node:assert/strict";
import { Muse, MuseError, prompt, say, untrusted } from "@priemskiyyy/muse";
import type { Answer, Diagnostic, Model } from "@priemskiyyy/muse";
import { createMemoryStore, createMockModel } from "@priemskiyyy/muse/mock";
import {
  attack,
  createAnswers,
  createTestMuse,
  stress,
} from "@priemskiyyy/muse/testing";
import { z } from "zod";

const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string(), text: z.string().max(200) }),
  models: ["writer", "backup"],
  maxTokens: 400,
  most: { usd: 0.02 },
  write: ({ topic }) => [say("One surprising fact about"), untrusted(topic)],
});

const [writer, backup] = [createMockModel(), createMockModel()];
const models: { writer: Model; backup: Model } = {
  writer: writer.model,
  backup: backup.model,
};

// Without a type of its own, so that a declaration has to name what it is.
export const muse = new Muse({
  models,
  prompts: { fact },
  store: createMemoryStore(),
});

const moon = { title: "Moon", text: "It drifts away." };

export const showFact = async ({ ask }: typeof muse) => {
  const answer: Answer<typeof moon> = await ask.fact({ topic: "space" });

  return answer.status === "done" ? answer.data.text : "No fact today";
};

writer.fail("refused");
backup.say(moon);
assert.equal(await showFact(muse), "It drifts away.");

const [note]: Diagnostic[] = muse.diagnostics.get();

assert.equal(note?.cost.usd, 0.0006);

writer.say(moon);
await muse.ask.fact({ topic: "space" }, { for: "1" });
assert.equal(
  (await muse.ask.fact({ topic: "space" }, { for: "1" })).status,
  "done",
);
await assert.rejects(muse.ask.fact({ topic: "" }), MuseError);

const test = createTestMuse(muse);

test.say.fact(moon);
assert.equal(await showFact(test.muse), "It drifts away.");

const good = { fact: moon };

assert.deepEqual(await attack({ muse, good, run: showFact }), []);
assert.equal(
  (await stress({ muse, good, run: showFact, runs: 20 })).found,
  null,
);
assert.equal(Object.keys(createAnswers(moon)).length, 8);
