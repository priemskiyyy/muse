# @priemskiyyy/muse-cli

**The command of [Muse](https://github.com/priemskiyyy/muse).** It asks one prompt from a terminal, keeps real answers for your tests, and says whether a prompt is still good and what it has cost.

> This is the first version. [What was checked](https://github.com/priemskiyyy/muse/blob/main/docs/verification.md).

```sh
pnpm add -D @priemskiyyy/muse @priemskiyyy/muse-cli
```

```ts
// muse.config.ts
import { config } from "@priemskiyyy/muse-cli";
import { muse, writeFact } from "src/muse";

export default config({
  muse,
  examples: { fact: [{ topic: "space" }, { topic: "moss" }] },
  measures: { fact: { short: ({ data }) => data.text.length <= 120 } },
  runs: { writeFact },
  good: { fact: { title: "Moon", text: "It drifts away." } },
});
```

| Command                       | Does                                                               |
| ----------------------------- | ------------------------------------------------------------------ |
| `muse ask fact --topic space` | One question. Says the price and waits for your yes                |
| `muse record --most 0.50`     | Keeps an answer to every example and every run, for your tests     |
| `muse eval --most 0.50`       | Compares the quality and the price of a prompt with the last time  |
| `muse attack`                 | Plays everything that a model does wrong against your runs         |
| `muse stress`                 | Plays random histories against them, and says the shortest bad one |
| `muse cost --last 7d`         | What every prompt has cost                                         |

**No command spends money that you have not allowed.** `attack`, `stress` and `cost` ask no model at all.

It ends with 1 when there is something to look at, and with 2 when it could not run. `--json` says the same for a program, and `--help` says everything else.

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const fact = prompt({
  input: z.object({ topic: z.string() }),
  output: z.object({ title: z.string(), text: z.string() }),
  models: ["writer"],
  maxTokens: 250,
  write: ({ topic }) => `One fact about ${topic}`,
});

export const muse = new Muse({
  models: { writer: createMockModel().model },
  prompts: { fact },
});

export const writeFact = async ({ ask }: Pick<typeof muse, "ask">) => {
  const answer = await ask.fact({ topic: "space" });

  if (answer.status !== "done") {
    return "No fact today";
  }

  return answer.data.text;
};
```

[Documentation](https://github.com/priemskiyyy/muse/blob/main/docs/cli.md) · [MIT](https://github.com/priemskiyyy/muse/blob/main/LICENSE)
