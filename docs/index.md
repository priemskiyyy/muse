---
title: What Muse is
description: "One typed question to a model, with a checked answer, a second model and a limit for the money."
---

# What Muse is

**One typed question to a model, with a checked answer, a second model and a limit for the money.** You write the question once, with a schema for what goes in and one for what comes out. Muse asks, checks, asks the next model when the first one could not, and tells you what came of it. It never throws because of a model.

> This is an early version. Two models that cost nothing have answered through it, and no other one yet. [What was checked](./verification.md).

```ts
import { match } from "ts-pattern";
import { z } from "zod";
import { Muse, prompt, say, untrusted } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string(), text: z.string().max(200) }),
  models: ["writer", "backup"],
  most: { usd: 0.02 },
  maxTokens: 400,
  write: ({ topic }) => [say("One surprising fact about"), untrusted(topic)],
});

const writer = createMockModel();
const backup = createMockModel();

const muse = new Muse({
  models: { writer: writer.model, backup: backup.model },
  prompts: { fact },
});

writer.fail("too busy");
backup.say({ title: "Moon", text: "It drifts away." });

const text = match(await muse.ask.fact({ topic: "space" }))
  .with({ status: "done" }, ({ data }) => data.text)
  .with({ status: "refused" }, () => "Ask for something else")
  .with({ status: "unavailable" }, ({ again }) => `Try again in ${again.in}`)
  .with(
    { status: "invalid" },
    { status: "cut off" },
    { status: "too expensive" },
    () => "No fact today",
  )
  .exhaustive();

text; // "It drifts away."
```

## When you need it

- An app asks a model for data, and the data has to fit: a title and a text, one word of three, a list of scenes.
- It has to go on when the provider is busy, refuses, or answers with half a JSON.
- Somebody pays for it, and wants to know how much, and never more than that.

## When you do not

- **A chat.** The AI SDK and TanStack AI do that well, with messages, tools and a screen.
- **An agent** that works for an hour, or somewhere where a lost step must come back. Use something that keeps its steps.
- **Pictures, sound or video as an answer.** Muse reads pictures and writes data.
- **Searching in your documents.** Find the text first, and ask Muse about it then.

## What it does not promise

An answer that fits the schema can still be wrong. Muse checks what you can write down: the shape, and your [`checks`](./answers.md#what-a-schema-cannot-say). Whether the Moon really drifts away, it does not know. (It does, 3.8 centimetres a year.)
