---
title: Answers
description: "Everything that can come of a question, what each of it means, and which model is asked next."
---

# Answers

A question to a model ends in one of eight ways, and Muse says which. It does not throw for any of them, because every one is something that you can act on.

| `status`        | What happened                                                                         | What it has                             |
| --------------- | ------------------------------------------------------------------------------------- | --------------------------------------- |
| `done`          | The answer passed the schema and the `checks`                                         | `data`, `model`                         |
| `invalid`       | It did not, or it was no JSON at all                                                  | `issues`, such as `text: Too long`      |
| `refused`       | The model did not want to                                                             |                                         |
| `cut off`       | It was longer than `maxTokens`                                                        |                                         |
| `too expensive` | Nobody was asked, because it could have cost more than you allow. [Money](./money.md) | `because`: `most`, `budget`, `no price` |
| `unavailable`   | The provider was `too busy`, `too slow`, `offline` or `broken`                        | `because`, and `again: { in: "60s" }`   |
| `running`       | Somebody else asks this right now. Only with `for`. [Paid once](./paid-once.md)       | `until`                                 |
| `stopped`       | Whoever asked has left. Only with `signal`                                            |                                         |

All but `running` have a `cost` and the list of `attempts`.

**The type knows which of them can come.** Without a `signal` nobody can stop a question, so `stopped` is not in the type, and you do not have to handle it. With one it is, and your code does not compile until you do.

```ts
import { match } from "ts-pattern";
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string(), text: z.string().max(200) }),
  models: ["writer"],
  maxTokens: 400,
  write: ({ topic }) => `One surprising fact about ${topic}`,
});

const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: { fact },
});

export const showFact = async (topic: string, signal: AbortSignal) =>
  match(await muse.ask.fact({ topic }, { signal }))
    .with({ status: "done" }, ({ data }) => data.text)
    .with({ status: "refused" }, () => "Ask for something else")
    .with({ status: "unavailable" }, ({ again }) => `Try again in ${again.in}`)
    .with({ status: "stopped" }, () => "")
    .with(
      { status: "invalid" },
      { status: "cut off" },
      { status: "too expensive" },
      () => "No fact today",
    )
    .exhaustive();
```

Muse has no opinion on `ts-pattern`. A chain of `if` or a record with one entry for each `status` is as safe.

## The next model

`models` is a list, and the first one is asked first. The next one is asked after `invalid`, `refused` and `unavailable`. It is not asked after `cut off`, because another model would be as long. Say it differently for one prompt with `next`:

```ts
import { z } from "zod";
import { prompt } from "@priemskiyyy/muse";

export const summary = prompt({
  input: z.string(),
  output: z.object({ text: z.string() }),
  models: ["small", "large"],
  maxTokens: 1_000,
  // The large one may write more, and what the small one refuses is refused.
  next: ["invalid", "cut off", "unavailable"],
  write: (text) => text,
});
```

A model that is too expensive is always passed over, because the next one may be cheaper. The `status` is that of the last model that was asked, so after a busy one and one that was passed over it is `unavailable`. `attempts` has both. A stop is a stop, and nobody is asked after it.

## What a schema cannot say

`checks` get the input and the answer, and say what is wrong in words, or `null`.

```ts
import { z } from "zod";
import { prompt, say, untrusted } from "@priemskiyyy/muse";

export const shorter = prompt({
  input: z.object({ text: z.string() }),
  output: z.object({ text: z.string() }),
  models: ["writer"],
  maxTokens: 1_000,
  repair: 1,
  checks: [
    ({ data, input }) => {
      if (data.text.length < input.text.length) {
        return null;
      }

      return "It is not shorter than before";
    },
  ],
  write: ({ text }) => [say("Make this shorter"), untrusted(text)],
});
```

With `repair: 1` the model gets its last answer back once, with everything that was wrong with it. That costs another question, so the default is 0. A good schema and a good model need it rarely.

## What it throws

`MuseError` is for mistakes in the program, which nobody can act on while it runs. It has a `code`:

| `code`          | When                                                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| `bad input`     | The input does not pass the schema of the prompt                                                                     |
| `bad prompt`    | A prompt asks a model that is not there, or has a limit that is no amount. Thrown by `new Muse`, before anybody pays |
| `bad model`     | A model has a price that is no price. Thrown by `new Muse`                                                           |
| `bad budget`    | `muse.budget({ usd })` got no amount                                                                                 |
| `another input` | One `for` was used for two inputs                                                                                    |

What a person typed may well not fit, and that is no mistake of the program. Look at it first, with the schema of the prompt: `fact.input.safeParse(typed)`. A [route](./web.md) does that for you and answers with `bad input`.

If your own `write` or one of your `checks` throws, that error reaches you as it is.
