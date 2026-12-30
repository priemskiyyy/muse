# @priemskiyyy/muse-tanstack

**An adapter of TanStack AI as a model for [Muse](https://github.com/priemskiyyy/muse).**

> This is an early version. Two models that cost nothing have answered through it, and no other one yet. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-tanstack @tanstack/ai @tanstack/ai-openrouter
```

```ts
import { tanstack } from "@priemskiyyy/muse-tanstack";
import { openRouterText } from "@tanstack/ai-openrouter";

export const backup = tanstack({
  adapter: openRouterText("anthropic/claude-haiku-4.5"),
  // Dollars for a million tokens. OpenRouter also says what an answer really cost, and then that counts.
  price: { in: 1, out: 5 },
});
```

- One request for each attempt. The clients in the adapters try again by themselves, one of them for an hour, and Muse would not see what that costs.
- The limit reaches the model. Every provider has another name for it, and an adapter says nothing when it gets a wrong one. Muse knows the ones of Anthropic, Bedrock, BytePlus, Cloudflare, Gemini, Grok, Groq, Mistral, Ollama, OpenAI and OpenRouter. For another one there is `limit: (tokens) => ({ max_tokens: tokens })`.
- With `@tanstack/ai-openrouter` 1.4.1 a stop can come too late. [An `HTTPClient`](https://github.com/priemskiyyy/muse/blob/main/docs/models.md#a-stop-with-openrouter) helps.
- `refused`, `cut off`, `garbled` and `unavailable` are answers, and never an error.
- Options such as `temperature` belong to the adapter: `defaultModelOptions`.

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/models.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
