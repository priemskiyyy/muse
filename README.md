# Muse

**One typed question to a model, with a checked answer, a second model and a limit for the money.**

> This is an early version. Two models that cost nothing have answered through it, and no other one yet. [What was checked, and what was not](docs/verification.md).

A model answers with text. It is busy, it refuses, it stops in the middle, it forgets a field, and it sends a bill for all of that. Most code around a model handles two of these and finds the others in production. Muse gives every one of them a name and a type, asks the next model when that helps, and looks at the money **before** it asks.

```sh
pnpm add @priemskiyyy/muse zod
```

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

- **What can come back is in the type**, and nothing else is. `stopped` is only there when somebody can stop it.
- **What was spent and the worst price of the next attempt are never above `most`.** What nobody knows is `null`, and never 0.
- **One `for` is paid once**, however often somebody presses, and on however many servers.
- **Tools with a price.** A model may look something up before it answers, and the worst price has every step in it.
- **Vectors, too.** `muse.embed` has the same prices and the same second model, and `findRepeats` finds the texts that say the same.
- **Nothing private in a log.** `muse.diagnostics` has every attempt and its cost, and no word of a question.
- **Test it without a model.** `attack` runs your code with everything that a model does wrong, and `stress` with histories that nobody thought of.

## Packages

| Package                                           | What it is                                                                                   |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [`@priemskiyyy/muse`](packages/core)              | The core. It depends on nothing. `/mock`, `/testing`, and `/server` and `/client` for a page |
| [`@priemskiyyy/muse-ai`](packages/ai)             | Models of the AI SDK, also the ones that make vectors                                        |
| [`@priemskiyyy/muse-tanstack`](packages/tanstack) | Adapters of TanStack AI                                                                      |
| [`@priemskiyyy/muse-postgres`](packages/postgres) | Kept answers in PostgreSQL, for postgres.js, Bun, pg, Drizzle, Kysely and PGlite             |
| [`@priemskiyyy/muse-d1`](packages/d1)             | Kept answers in D1 of Cloudflare                                                             |
| [`@priemskiyyy/muse-purse`](packages/purse)       | Budgets that last, and customers who pay for good answers, with Purse                        |
| [`@priemskiyyy/muse-cli`](packages/cli)           | The command `muse`: real answers for tests, evals, stress tests and costs                    |
| [`@priemskiyyy/muse-devtools`](packages/devtools) | A panel in your page with every question, its models and its price                           |
| [`@priemskiyyy/muse-hono`](packages/hono)         | Prompts as a route of Hono                                                                   |
| [`@priemskiyyy/muse-react`](packages/react)       | A hook that shows an answer while it grows                                                   |
| [`@priemskiyyy/muse-effect`](packages/effect)     | Effects, streams and tagged errors, and models of Effect AI                                  |

## Documentation

**Begin:** [What Muse is](docs/index.md) · [Getting started](docs/getting-started.md) · [Real models](docs/models.md) · [Answers](docs/answers.md) · [Tools](docs/tools.md) · [Text of others](docs/untrusted.md)

**Money:** [Money](docs/money.md) · [Money that lasts](docs/purse.md) · [Paid once](docs/paid-once.md) · [Where answers are kept](docs/stores.md)

**On a screen:** [Streams](docs/streams.md) · [Open it to a page](docs/web.md) · [React](docs/react.md) · [Effect](docs/effect.md)

**Is it good?** [Testing](docs/testing.md) · [Is it still good?](docs/evals.md) · [The command](docs/cli.md) · [Watch it](docs/devtools.md)

**More:** [Texts that say the same](docs/vectors.md) · [In your own library](docs/in-a-library.md) · [Your own adapter](docs/adapters.md)

Coding agents find a skill in the core: [ask a model](packages/core/skills/ask-a-model/SKILL.md).

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT](LICENSE)
