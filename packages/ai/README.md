# @priemskiyyy/muse-ai

**A model of the AI SDK for [Muse](https://github.com/priemskiyyy/muse).** Any provider that the SDK knows.

> This is an early version. Two models that cost nothing have answered through it, and no other one yet. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-ai ai @ai-sdk/openai
```

```ts
import { openai } from "@ai-sdk/openai";
import { ai } from "@priemskiyyy/muse-ai";

export const writer = ai({
  model: openai("gpt-5-mini"),
  // Dollars for a million tokens. Look at the page of your provider.
  price: { in: 0.25, out: 2 },
});
```

- One request for each attempt. The SDK asks up to three times by itself, and Muse would not see what that costs.
- `refused`, `cut off`, `garbled` and `unavailable` are answers, and never an error.
- Nothing of a question or an answer gets into the log or into the telemetry.
- Settings such as `temperature` belong to the model: `wrapLanguageModel` with `defaultSettingsMiddleware`.

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/models.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
