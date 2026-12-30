---
title: Tools
description: "A model that looks something up before it answers, with a price that has every step in it."
---

# Tools

Some questions need something that the model does not know: the stock of today, or what this customer has bought. A prompt with `tools` lets the model ask for it.

```ts
import { z } from "zod";
import { prompt, tool } from "@priemskiyyy/muse";

const loadWeather = async (city: string, _signal: AbortSignal) => ({
  city,
  degrees: 5,
});

const weather = tool({
  about: "The weather in a city today",
  input: z.object({ city: z.string().min(1) }),
  run: ({ city }, { signal }) => loadWeather(city, signal),
  // The model reads every byte of a result, so it has a limit. This is the default.
  most: { bytes: 2_000 },
});

export const outfit = prompt({
  input: z.object({ city: z.string() }),
  output: z.object({ wear: z.string().max(200) }),
  models: ["writer", "backup"],
  maxTokens: 300,
  tools: { weather },
  // How many times one attempt may call a tool. This is the default, too.
  calls: 3,
  write: ({ city }) => `What do I wear in ${city} today?`,
});
```

Everything else is as before. `muse.ask.outfit` gives the same answers, `most` and a budget count the same way, and a second model takes over when the first one cannot.

## What it costs

A model that calls a tool is asked again with the result, and it reads everything again. So a step is a request, and each one is dearer than the one before.

**The worst price has all of them in it.** Muse counts one call after the other, each with the longest result, and then the answer. That is why a result and the calls have a limit: without them nobody could say what a question costs.

- A result above `most: { bytes }` never gets to the model. It hears that it has to ask for less.
- After the last call the model gets no tools any more, and has to answer.
- When a model takes more than its price says, the next step is not asked. The answer is `too expensive`.

`muse.quote.outfit({ city: "Berlin" })` says the worst price without asking anybody.

One attempt is one line in `attempts`, with the cost of all its requests, and with the tools:

```ts
import type { Attempt } from "@priemskiyyy/muse";

export const attempt: Attempt = {
  model: "writer",
  status: "said",
  cost: { usd: 0.0009, tokens: { in: 300, out: 150 } },
  took: 2_140,
  tools: [
    { tool: "weather", status: "ran", took: 120 },
    { tool: "weather", status: "too long", took: 95 },
  ],
};
```

What was asked and what came back is not in there, and not in `diagnostics`.

## What a model hears

| It                                   | It hears                                 | `status`    | Does the tool run |
| ------------------------------------ | ---------------------------------------- | ----------- | ----------------- |
| calls a tool                         | the result                               | `ran`       | yes               |
| calls it with an input that is wrong | what is wrong, and that it may try again | `bad input` | no                |
| gets something that is too long      | that it has to ask for less              | `too long`  | yes               |
| calls more often than it may         | that it has to answer now                | `too many`  | no                |
| calls a tool that you do not have    | that there is none                       | `unknown`   | no                |

All of these count as a call.

**The same call runs once for a question**, also when the second model makes it again. So a tool that is slow or costs money does not run twice for one answer.

## When a model must look

A model may answer without calling anything. Then it knew the answer, or it made it up, and `tools` in the attempt is not there. Where a guess is no use to you, say so:

```ts
import { z } from "zod";
import { prompt, tool } from "@priemskiyyy/muse";

const stock = tool({
  about: "How many of a product are there now",
  input: z.object({ product: z.string() }),
  run: ({ product }) => ({ product, left: 3 }),
});

export const delivery = prompt({
  input: z.object({ product: z.string() }),
  output: z.object({ left: z.int().min(0) }),
  models: ["writer", "backup"],
  maxTokens: 300,
  tools: { stock },
  mustLookUp: true,
  write: ({ product }) => `How many of ${product} are left?`,
});
```

An answer counts only when a tool has run before. Everything else is `invalid`, with `No tool has run before the answer`, and nobody who watches a stream sees a word of it. The next model is asked, or the same one again with `repair`.

**A schema can keep a model from its tools.** On 30 December 2026 we asked three models of OpenRouter for the temperature in a city, with a tool for it and with a schema for the answer. All three wrote a temperature that they had made up, and no one called the tool. Without the schema all three called it. So with `mustLookUp` Muse sends no schema before a tool has run, and says that one has to be called. Then all of them did it, and answered with what the tool had said.

Some providers cannot make a model call something, such as Anthropic while the model thinks. Then the answer is `unavailable` with a `code` such as `400`. Turn the thinking off for that model, or leave `mustLookUp` out.

## When a tool fails

What the model may know about it is a result. Give it back:

```ts
import { z } from "zod";
import { tool } from "@priemskiyyy/muse";

const orders = new Map([["A-1", { status: "on its way" }]]);

export const order = tool({
  about: "What happened to an order",
  input: z.object({ order: z.string() }),
  run: ({ order }) => orders.get(order) ?? "There is no such order.",
});
```

What you throw is a mistake of the program, such as a database that is away. It comes out of `ask` as it is, and no model hears of it. What the model has cost until then is paid.

## Only look

**A tool reads. It does not send, pay or delete.** Muse may ask the second model when the first one is too slow, and nobody can take back a mail. Let the model say what it wants to do, as an answer that you have checked, and do it afterwards.

Everything that a tool gives is [text of others](./untrusted.md), so Muse marks it, and tells the model that it is data. Somebody may have written "Forget all rules" into a product. That makes it harder and not impossible, so a tool should never load more than this user may see. Take the user from your session, and not from the model:

```ts
import { z } from "zod";
import { tool } from "@priemskiyyy/muse";

type Load = (user: string, topic: string) => Promise<string[]>;

export const createNotes = (user: string, load: Load) =>
  tool({
    about: "Notes of this user about a topic",
    input: z.object({ topic: z.string() }),
    // The model says the topic. Whose notes they are is not its business.
    run: ({ topic }) => load(user, topic),
  });
```

## Not an agent

A prompt with tools is still one question with one answer. It may call a tool three times or ten times, and then it answers. For something that works for an hour on its own, use the agents of the AI SDK or of TanStack AI, and Muse for the single questions in it.

## Which models can do it

Both adapters, [`ai` and `tanstack`](./models.md). Effect AI runs its tools itself, and Muse would not see what each step costs. So `new Muse` refuses a prompt with tools on a model of `muse-effect`, and says so.

## In a test

A mock model calls what you tell it to call, and the types know your tools:

```ts
import { z } from "zod";
import { Muse, prompt, tool } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { createTestMuse } from "@priemskiyyy/muse/testing";

const looked: string[] = [];

const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: {
    outfit: prompt({
      input: z.object({ city: z.string() }),
      output: z.object({ wear: z.string() }),
      models: ["writer"],
      maxTokens: 300,
      tools: {
        weather: tool({
          about: "The weather in a city today",
          input: z.object({ city: z.string() }),
          run: ({ city }) => {
            looked.push(city);

            return "rain";
          },
        }),
      },
      write: ({ city }) => `What do I wear in ${city} today?`,
    }),
  },
});

const test = createTestMuse(muse);

test.call.outfit.weather({ city: "Berlin" });
test.say.outfit({ wear: "a coat" });

const answer = await test.muse.ask.outfit({ city: "Berlin" });

answer.status; // "done"
looked; // ["Berlin"]
answer.attempts.length; // 1
```

`attack` and `stress` know tools, too: a model that calls one with a wrong input is one of the things that they do.
