---
title: Is it still good?
description: "Real answers on a tape for your tests, and numbers that say whether a change of a prompt made it better or worse."
---

# Is it still good?

A test with a mock says that your code is right. It does not say that the prompt is. For that you need real answers, and they cost money. So Muse keeps them.

## Real answers without a network

A tape stands before your models. It asks them only what is not on it yet.

```ts
import { createTape } from "@priemskiyyy/muse/testing";
import { muse, writer } from "src/muse";

writer.say({ title: "Moon", text: "It drifts away." });

const tape = createTape();
const recorded = tape.record(muse);

await recorded.ask.fact({ topic: "space" }); // Asks, and pays.
await recorded.ask.fact({ topic: "space" }); // Is on the tape, and free.

// `tape.lines()` is plain JSON. Keep it in a file next to your tests.
const lines: unknown = JSON.parse(JSON.stringify(tape.lines()));
const again = await createTape(lines).play(muse).ask.fact({ topic: "space" });

again.status; // "done"
writer.asked.length; // 1
```

`record` is for your machine, and `play` is for the tests. A question that is not on the tape is `unavailable` there, and its attempt has the `code` `not on the tape`. Nobody asks a model by mistake.

An answer belongs to the whole question: the model, the text, the schema, the limit and the tools. **When you change a prompt, its old answers are gone,** and that is right, because nobody knows what the model says now. `tape.used()` has only the lines that somebody has asked for, so what is too old can leave the file.

The question itself is not in the file, only its fingerprint. **The answers are.** Do not record what a customer wrote.

## Numbers for a prompt

`evaluate` asks one prompt all your examples, and says how good the answers are.

```ts
import { evaluate, guessLanguage } from "@priemskiyyy/muse/testing";
import { muse, writer } from "src/muse";

writer.say({ title: "Moon", text: "It drifts away from us every year." });
writer.say({ title: "Moss", text: "Moos hat keine Wurzeln und ist sehr alt." });

const { answers, report, spent } = await evaluate({
  muse,
  prompt: "fact",
  examples: [{ topic: "space" }, { topic: "moss" }],
  measures: {
    short: ({ data }) => data.text.length <= 120,
    english: ({ data }) => guessLanguage(data.text) === "en",
  },
  most: { usd: 0.5 },
});

report.done; // 1
report.scores["english"]; // 0.5
report.usd; // 0.0003
```

It asks your real models, and never spends more than `most` for all of it together. With `tape.play(muse)` it asks nobody, so you can work on a measure for free.

| In the report | What it is                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------- |
| `answers`     | How many questions were asked: the examples, `times` each                                    |
| `done`        | The share of good answers. The schema and the `checks` have seen those                       |
| `others`      | What became of the other ones, such as `{ refused: 1 }`                                      |
| `scores`      | The mean of every measure                                                                    |
| `repeats`     | The share of good answers that say nearly the same as an earlier one                         |
| `usd`         | What one answer has cost. `null` when nobody knows it for one of them                        |
| `took`        | The milliseconds of the answer in the middle, so one that was very slow does not change much |

**There is no word of an answer in the report,** so it can stand in your repository. `answers` has all of them, for reading.

A measure says `true` or `false`, or a number from 0 to 1. `null` means that it has nothing to say about this one. Begin with what code can see: the length, the language, a word that must not be there. `guessLanguage` knows nineteen languages and needs a sentence.

## A model as the judge

A measure gets `ask`, and what it asks is paid from the same `most`.

```ts
import { createMockModel } from "@priemskiyyy/muse/mock";
import { Muse, prompt } from "@priemskiyyy/muse";
import { evaluate } from "@priemskiyyy/muse/testing";
import { z } from "zod";

const [writer, judge] = [createMockModel(), createMockModel()];

const muse = new Muse({
  models: { writer: writer.model, judge: judge.model },
  prompts: {
    fact: prompt({
      input: z.string(),
      output: z.string(),
      models: ["writer"],
      maxTokens: 400,
      write: (topic) => `One fact about ${topic}`,
    }),
    grade: prompt({
      input: z.string(),
      output: z.object({ isTrue: z.boolean() }),
      models: ["judge"],
      maxTokens: 50,
      write: (text) => `Is this true?\n${text}`,
    }),
  },
});

writer.say("The moon drifts away.");
judge.say({ isTrue: true });

const { report } = await evaluate({
  muse,
  prompt: "fact",
  examples: ["space"],
  measures: {
    true: async ({ ask, data }) => {
      const answer = await ask.grade(data);

      // A judge that said nothing has not said "wrong".
      if (answer.status !== "done") {
        return null;
      }

      return answer.data.isTrue;
    },
  },
  most: { usd: 0.5 },
});

report.scores["true"]; // 1
```

**A judge is wrong, too.** It likes long answers, and it likes its own. Read fifty of its answers yourself before you believe the number, and never let it be the only one.

## Better or worse

`compareEvaluations` puts two reports next to each other.

```ts
import { compareEvaluations } from "@priemskiyyy/muse/testing";
import type { EvaluationReport } from "@priemskiyyy/muse/testing";

const last: EvaluationReport = {
  answers: 40,
  done: 0.95,
  others: { refused: 2 },
  scores: { short: 0.9 },
  repeats: 0.05,
  usd: 0.0004,
  took: 1_200,
};

const now = { ...last, scores: { short: 0.7 }, usd: 0.0003 };

const changes = compareEvaluations(last, now);

changes.find(({ what }) => what === "short")?.is; // "worse"
changes.find(({ what }) => what === "usd")?.is; // "better"
changes.find(({ what }) => what === "done")?.is; // "same"
```

No model says the same thing twice, so a small difference is chance. A share has to move by 0.05, a price by a tenth, and the time by half. With twenty answers, one more bad one is 0.05 already: ask forty or more before you believe it.

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

export const writer = createMockModel();

export const muse = new Muse({
  models: { writer: writer.model },
  prompts: {
    fact: prompt({
      input: z.object({ topic: z.string() }),
      output: z.object({ title: z.string(), text: z.string().max(200) }),
      models: ["writer"],
      maxTokens: 400,
      write: ({ topic }) => `One fact about ${topic}`,
    }),
  },
});
```
