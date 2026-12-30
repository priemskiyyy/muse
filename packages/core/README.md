# @priemskiyyy/muse

**One typed question to a model, with a checked answer, a second model and a limit for the money.** It depends on nothing.

> This is an early version. Two models that cost nothing have answered through it, and no other one yet. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```ts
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

const answer = await muse.ask.fact({ topic: "space" });

answer.status; // "done"
```

- `muse.ask.fact(input)` gives an answer with a `status`, and never throws because of a model.
- `muse.stream.fact(input)` gives one that grows.
- `muse.quote.fact(input)` says what it may cost at most, and asks nobody.
- `muse.budget({ usd: 0.5 })` is one limit for many questions.
- `muse.diagnostics` has the last hundred questions with their cost, and no text.

`@priemskiyyy/muse/mock` has models and a store for tests, and `@priemskiyyy/muse/testing` runs your code with everything that a model does wrong.

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/index.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
