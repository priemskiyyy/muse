---
title: Effect
description: "Muse as effects and streams with tagged errors, and a model that is configured in Effect AI."
---

# Effect

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-effect effect
```

`effect(muse)` has the same prompts. The checked data is the value, and every other answer an error with a `_tag`.

```ts
import { Effect } from "effect";
import { effect } from "@priemskiyyy/muse-effect";
import { muse } from "src/muse";

const { ask } = effect(muse);

export const program = ask.fact({ topic: "space" }).pipe(
  Effect.map(({ text }) => text),
  Effect.catchTags({
    refused: () => Effect.succeed("Ask for something else"),
    unavailable: ({ again }) => Effect.succeed(`Try again in ${again.in}`),
    invalid: () => Effect.succeed("No fact today"),
    "cut off": () => Effect.succeed("No fact today"),
    "too expensive": () => Effect.succeed("No fact today"),
  }),
);
```

The tags are the `status` of [an answer](./answers.md), and what is in them is the same: the `cost`, the `issues`, the time to come again.

- **Interrupting the fiber stops the model.** So `Effect.timeout` and `Effect.race` cost what they have to, and no more. There is no `stopped`: whoever was interrupted hears nothing.
- **A `MuseError` is a defect.** It is a mistake of the program, and no error that somebody could handle.
- `ask.fact(input, { for: "fact:42" })` is [paid once](./paid-once.md), and then there is a `running`, too.
- `effect(muse.budget({ usd: 0.5 }))` works like the rest, for one program with [its own budget](./money.md).

Do not put `Effect.retry` around it. Muse asks the next model itself, and a retry begins with the first one and pays again. Take `next` and `repair` of your prompt.

## A stream

```ts
import { Console, Effect, Stream } from "effect";
import { effect } from "@priemskiyyy/muse-effect";
import { muse } from "src/muse";

export const program = effect(muse)
  .stream.fact({ topic: "space" })
  .pipe(
    Stream.runForEach((state) => {
      if (state.status === "writing") {
        return Console.log(state.partial?.title ?? "...");
      }

      return Console.log(state.data.text);
    }),
    Effect.catchTag("unavailable", ({ again }) => Console.log(again.in)),
  );
```

The last value is `done` with the checked data. Whoever reads slowly misses some of the parts in between, and never the last one. When the stream is left, with `Stream.take` or an interrupt, the model stops.

## Tools

A model of Effect AI gets no [tools](./tools.md). Effect AI runs them itself, and asks the model again itself, so Muse would not see what each step costs. `new Muse` refuses such a prompt. The effects of a `Muse` whose models come from `ai` or `tanstack` may have tools like all others.

## A model of Effect AI

An app that has its providers in Effect AI can give them to Muse:

```ts
import { OpenAiClient, OpenAiLanguageModel } from "@effect/ai-openai";
import { Config, Context, Effect, Layer } from "effect";
import { LanguageModel } from "effect/ai";
import { FetchHttpClient } from "effect/http";
import { Muse } from "@priemskiyyy/muse";
import { model } from "@priemskiyyy/muse-effect";
import { fact } from "src/prompts";

const OpenAi = OpenAiLanguageModel.layer({ model: "gpt-5-mini" }).pipe(
  Layer.provide(
    OpenAiClient.layerConfig({ apiKey: Config.Redacted("OPENAI_API_KEY") }),
  ),
  Layer.provide(FetchHttpClient.layer),
);

export const createMuse = Effect.gen(function* () {
  const writer = model(yield* LanguageModel.LanguageModel, {
    price: { in: 0.25, out: 2 },
    limit: (max_output_tokens) =>
      Context.make(OpenAiLanguageModel.Config, { max_output_tokens }),
  });

  return new Muse({ models: { writer }, prompts: { fact } });
}).pipe(Effect.provide(OpenAi));
```

**`limit` has to be there.** Effect AI has no word for how long an answer may be. Every provider reads its own `Config`, and without the limit nobody would know the worst price:

| Provider                       | `limit`                                                                                              |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `@effect/ai-anthropic`         | `(max_tokens) => Context.make(AnthropicLanguageModel.Config, { max_tokens })`                        |
| `@effect/ai-openai`, `-compat` | `(max_output_tokens) => Context.make(OpenAiLanguageModel.Config, { max_output_tokens })`             |
| `@effect/ai-openrouter`        | `(max_tokens) => Context.make(OpenRouterLanguageModel.Config, { max_tokens })`                       |
| `@effect/ai-amazon-bedrock`    | `(maxTokens) => Context.make(AmazonBedrockLanguageModel.Config, { inferenceConfig: { maxTokens } })` |

- **An answer does not grow with such a model.** Effect AI gives a typed answer only at once, so there is one part, and then the end. For a screen that shows it early, take the [AI SDK or TanStack AI](./models.md).
- `context` takes the services that the model should find around it, such as the tracer of your app: `model(service, { ..., context: yield* Effect.context<never>() })`.
- **Anthropic takes no tree there.** Effect AI refuses a schema that refers to itself, so nobody is asked, and it looks like `unavailable`.
- Effect AI has an `ExecutionPlan` for a second model. It does not know what an attempt costs, so here the prompt says who is next.

```ts
// src/prompts.ts
import { z } from "zod";
import { prompt, say, untrusted } from "@priemskiyyy/muse";

export const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string(), text: z.string() }),
  models: ["writer"],
  maxTokens: 400,
  write: ({ topic }) => [say("One fact about"), untrusted(topic)],
});
```

```ts
// src/muse.ts
import { Muse } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";
import { fact } from "src/prompts";

export const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: { fact },
});
```
