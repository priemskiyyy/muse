---
title: Streams
description: "An answer that grows while the model writes, with a button that stops it."
---

# Streams

`muse.stream` asks the same question as `muse.ask`, and shows the answer while it grows.

```ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string() }),
  output: z.object({ title: z.string(), text: z.string() }),
  models: ["writer", "backup"],
  maxTokens: 400,
  write: ({ topic }) => `One fact about ${topic}`,
});

const [writer, backup] = [createMockModel(), createMockModel()];

const muse = new Muse({
  models: { writer: writer.model, backup: backup.model },
  prompts: { fact },
});

writer.fail("refused");
backup.say({ title: "Moon", text: "It drifts away." });

const run = muse.stream.fact({ topic: "space" });

run.subscribe(() => {
  const state = run.get();

  if (state.status === "writing") {
    console.log(state.partial?.title);
  }
});

const answer = await run.answer;

answer.status; // "done"
run.get() === answer; // true
```

A run has four things:

- `get()` gives what there is now: `writing`, or the answer. The same object as long as nothing changed.
- `subscribe(listener)` calls you when it changes, and gives a function that leaves.
- `stop()` stops the model, so it writes no more than it has. What it wrote until then is paid for, and when nobody knows how much that was, a budget takes the worst price.
- `answer` is the promise of the end. It is the same as from `muse.ask`, and may always be `stopped`. When your input, a tool or a check of yours throws, only this one says so, and `get()` stays `writing`. So always wait for it, too.

That is the shape that `useSyncExternalStore` of React wants, and most other libraries take it as it is.

## A part is not an answer

`partial` has not been checked, and nothing in it has to be there yet. A word may be half a word, so an enum is a `string` in it. Show it, and do not act on it.

**Another model begins from nothing.** When the first one refuses in the middle of a sentence, `partial` is `null` again and `isRestarted` is `true`. Do not glue the two together.

There is no `for` here. A stream belongs to one who watches. To keep an answer that somebody has watched, keep `run.answer` yourself.
