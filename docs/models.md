---
title: Real models
description: "How to connect a model of the AI SDK or of TanStack AI, and what each of them does behind your back."
---

# Real models

Muse writes no adapter for OpenAI, Anthropic or OpenRouter. The AI SDK and TanStack AI have those, for dozens of providers, and Muse asks through them. Take the one that you have. You can also take both: the first model through one, and the second through the other.

**Only OpenRouter was asked for real**, on 30 December 2026: two models that cost nothing, through all three SDKs. For everybody else the packages of the providers are the real ones in our tests, and what they get back is played:

| Through     | Every kind of answer was played                                 | Only the question was looked at, and at most a few answers |
| ----------- | --------------------------------------------------------------- | ---------------------------------------------------------- |
| AI SDK      | Anthropic, OpenAI                                               |                                                            |
| TanStack AI | Anthropic, Gemini, Grok, OpenAI, OpenRouter                     | Bedrock, BytePlus, Cloudflare, Groq, Mistral, Ollama       |
| Effect AI   | Anthropic, OpenAI, OpenRouter, and what speaks like OpenAI does |                                                            |

Nobody has tried any other provider. The Converse API of Bedrock is one of those, and Bedrock in Effect AI only compiles.

So ask yours once before you count on it. [One command](./verification.md#a-real-model) does that for OpenAI, Anthropic and OpenRouter, with the AI SDK and with TanStack AI.

```ts
import { openai } from "@ai-sdk/openai";
import { Muse } from "@priemskiyyy/muse";
import { ai } from "@priemskiyyy/muse-ai";
import { tanstack } from "@priemskiyyy/muse-tanstack";
import { openRouterText } from "@tanstack/ai-openrouter";
import { fact } from "src/prompts";

export const muse = new Muse({
  models: {
    writer: ai({
      model: openai("gpt-5-mini"),
      price: { in: 0.25, out: 2 },
    }),
    backup: tanstack({
      adapter: openRouterText("anthropic/claude-haiku-4.5"),
      price: { in: 1, out: 5 },
    }),
  },
  prompts: { fact },
});
```

```ts
// src/prompts.ts
import { z } from "zod";
import { prompt, say, untrusted } from "@priemskiyyy/muse";

export const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string(), text: z.string().max(200) }),
  models: ["writer", "backup"],
  most: { usd: 0.02 },
  maxTokens: 400,
  write: ({ topic }) => [say("One surprising fact about"), untrusted(topic)],
});
```

The prices are examples. Look at the page of your provider: they are dollars for a million tokens.

`aiEmbedder` connects a model that [makes vectors](./vectors.md). An app that uses Effect AI [takes its models from there](./effect.md#a-model-of-effect-ai).

## The price

| Field         | What it is                                                               | Without it                                                           |
| ------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `in`, `out`   | A million tokens that the model reads, and that it writes                | They have to be there. Write `price: null` when you do not know them |
| `cache.read`  | Tokens that the provider had kept from the last question. Mostly cheaper | They cost as much as `in`, so the cost is too high and never too low |
| `cache.write` | Tokens that it keeps from now on. Dearer with Anthropic                  | Nobody knows the cost of such an answer, and it is `null`            |
| `image`       | One picture                                                              | A question with a picture is not asked where there is a limit        |

OpenRouter says the real cost with every answer, and TanStack AI hands it on. Then `cost` is that one. The price is still needed for the worst case, before the question.

## What Muse switches off

**The retries.** The AI SDK asks up to three times, and the clients inside of the adapters of TanStack AI do that, too. The one for OpenRouter goes on for an hour. All of that would be money that Muse does not see. So there is one request for each attempt, and the next one is the `next` of your prompt. An adapter that Muse does not know, and that you give your own `limit`, may still try again inside: the one of TanStack AI for the interactions of Gemini sent five requests for one question.

**The recording.** When you have registered a telemetry with the AI SDK, it hears of every question of Muse, with the name of the prompt and the tokens, and without the texts. Neither SDK writes an error into the log, because the question may be in it.

## Options of a model

Things like `temperature` belong to the model, and not to Muse. Both SDKs have a place for them:

```ts
import { openai } from "@ai-sdk/openai";
import { ai } from "@priemskiyyy/muse-ai";
import { tanstack } from "@priemskiyyy/muse-tanstack";
import { openaiText } from "@tanstack/ai-openai";
import { defaultSettingsMiddleware, wrapLanguageModel } from "ai";

export const calm = ai({
  model: wrapLanguageModel({
    model: openai("gpt-4.1-mini"),
    middleware: defaultSettingsMiddleware({ settings: { temperature: 0.2 } }),
  }),
  price: { in: 0.4, out: 1.6 },
});

export const calmToo = tanstack({
  adapter: openaiText("gpt-4.1-mini", {
    defaultModelOptions: { temperature: 0.2 },
  }),
  price: { in: 0.4, out: 1.6 },
});
```

Leave `maxTokens` to Muse. It is a part of the worst price.

## A stop with OpenRouter

A stop ends your question at once. With `@tanstack/ai-openrouter` 1.4.1, the newest one on 29 December 2026, the request behind it can stay open. That happens when the answer has not begun and Node tidies up its memory: the adapter loses the stop then. Muse ends the request as soon as the answer begins, and what the model did until then may be on your bill.

Give the adapter an `HTTPClient` from the SDK of OpenRouter (`pnpm add @openrouter/sdk`). It holds on to the stop:

```ts
import { HTTPClient } from "@openrouter/sdk";
import { openRouterText } from "@tanstack/ai-openrouter";

export const adapter = openRouterText("anthropic/claude-haiku-4.5", {
  httpClient: new HTTPClient(),
});
```

TanStack AI has [repaired that](https://github.com/TanStack/ai/pull/2694) already, and with that repair the adapter needs no `HTTPClient`.

## A limit that is really one

Every provider has another name for `maxTokens`: `max_output_tokens`, `max_completion_tokens`, `num_predict`. An adapter of TanStack AI does not complain about a wrong one. It just does not send it, and the model writes as much as it likes. Muse knows the names for Anthropic, Bedrock, BytePlus, Cloudflare, Gemini, Grok, Groq, Mistral, Ollama, OpenAI and OpenRouter, and for everything that speaks like OpenAI. For another one, say it:

```ts
import { tanstack } from "@priemskiyyy/muse-tanstack";
import type { AnyTextAdapter } from "@tanstack/ai";

export const createHouse = (adapter: AnyTextAdapter) =>
  tanstack({
    adapter,
    price: { in: 0.1, out: 0.4 },
    limit: (tokens) => ({ max_tokens: tokens }),
  });
```

Without it, `tanstack` throws a `MuseError`. A guess would be a limit that is none.

## Good to know

- **Reasoning is paid, too.** The tokens that a model thinks with count as `out`, and they count for `maxTokens`. A model that thinks for long may be `cut off` before it wrote a word, so give it room.
- **Anthropic and a thinking budget in the AI SDK.** `thinking.budgetTokens` comes on top of `maxTokens`, so an answer may cost more than the worst price. Set no fixed budget there, or add it to `price` with care.
- **Some models call no tool when they get a schema, too**, and make the answer up. [`mustLookUp`](./tools.md#when-a-model-must-look) is for that.
- **OpenAI wants every field**, and refuses a schema where one may be missing. So Muse asks every model for every field, and lets it say `null` where your schema has `.optional()` or `.default()`. You never see that `null`: the field is missing, or your default is there. Where the schema has `.nullable()`, `null` stays.
- **What OpenAI still refuses** is a `z.record`, a `z.tuple` and a `z.looseObject`, because not every part of them has a name. That looks like `unavailable`, with `broken` and the `code` `400`, and the next model is asked every time. Take a list of `{ name, value }` for the first one, and an object for the others.
- **Gemini takes no field that is always `null`**, like `z.object({ value: z.null() })`. With TanStack AI the SDK of Google refuses it before it asks, and that looks like `broken`, too. Leave the field out.
- **The newest models of Anthropic always think**, and they count that for `maxTokens`. Give them about twice what the answer needs.
- **An answer that never fitted the schema** is something that Claude can say itself. It is `garbled`, it is paid, and the model may be asked again.
- **Pictures with an address.** Some providers do not take an address, and then the SDK gets the picture from your server. Do not let a stranger choose the address.
- **`refused` is `invalid`** with the adapters of TanStack AI for Groq, Cloudflare and Mistral. They throw the reason away. The next model is asked in both cases.
- **`invalid` with a good answer in the log of your provider** is mostly JSON between fences or after a sentence. Muse does not look for JSON in a text. Take a model that has structured output, or `repair: 1`.
