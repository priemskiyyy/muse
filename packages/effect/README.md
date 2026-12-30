# @priemskiyyy/muse-effect

**[Muse](https://github.com/priemskiyyy/muse) for Effect.** Prompts as effects and streams with tagged errors, and a model that is configured in Effect AI.

> This is an early version. Two models that cost nothing have answered through it, and no other one yet. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/muse @priemskiyyy/muse-effect effect
```

```ts
import { Effect } from "effect";
import { effect } from "@priemskiyyy/muse-effect";
import { muse } from "src/muse";

const { ask } = effect(muse);

export const program = ask.fact({ topic: "space" }).pipe(
  Effect.map(({ title }) => title),
  Effect.catchTag("unavailable", ({ again }) =>
    Effect.succeed(`Try again in ${again.in}`),
  ),
);
```

- Every answer that is not `done` is an error with a tag, and the types have all of them.
- Interrupting the fiber stops the model, and so does leaving a stream.
- `model(languageModel, { price, limit })` makes a model for Muse of any `LanguageModel`. With such a one an answer does not grow, because Effect AI gives a typed answer only at once.

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt, say, untrusted } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string().min(1) }),
  output: z.object({ title: z.string() }),
  models: ["writer"],
  maxTokens: 400,
  write: ({ topic }) => [say("One fact about"), untrusted(topic)],
});

export const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: { fact },
});
```

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/effect.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
