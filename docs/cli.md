# The command

`muse` asks one prompt from a terminal, keeps real answers for your tests, and says whether a prompt is still good and what it has cost.

```sh
pnpm add -D @priemskiyyy/muse-cli
```

It asks with the `Muse` of your app, so it needs a `muse.config.ts` beside your package.json.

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

Only `muse` is needed. The names of your prompts, their inputs and their answers are checked, so a prompt that is gone is an error in this file. A database that has to be closed belongs in `close: () => sql.end()`.

| Command       | Does                                                               | Asks real models |
| ------------- | ------------------------------------------------------------------ | ---------------- |
| `muse ask`    | One question, with its price before and after                      | Yes              |
| `muse record` | Keeps an answer to every example and every run, for your tests     | Yes              |
| `muse eval`   | Compares the quality and the price of a prompt with the last time  | Yes, or the tape |
| `muse attack` | Plays everything that a model does wrong against your runs         | No               |
| `muse stress` | Plays random histories against them, and says the shortest bad one | No               |
| `muse cost`   | What every prompt has cost                                         | No               |

**No command spends money that you have not allowed.** `ask` shows the price and waits for a yes, and that is for all attempts together. Everything that asks more than once wants `--most`, in dollars, and never spends more than that, whatever your functions do.

It ends with 0 when all is well, with 1 when there is something to look at, and with 2 when it could not run. `--json` says the same for a program, with what went wrong.

## One question

```sh
muse ask fact --topic space
```

```text
writer: $0.001631 at most.
backup: $0.001631 at most.
Ask, for $0.003262 at most? [y/N] y
{
  "title": "Moon",
  "text": "It drifts away."
}
done, for $0.0003
  writer  said  $0.0003  812 ms
```

A field of the input is a flag. A prompt that takes no object gets its text behind its name, as in `muse ask title "It drifts away."`. One with deeper fields gets JSON there, and so does one with a field that has the name of a flag of `muse`, such as `last`: `muse ask fact '{"last":3}'`. `--most 0.01` is the yes, for a script where nobody sits.

## Real answers for your tests

```sh
muse record --most 0.50
```

It asks all `examples`, and calls all `runs`, and writes the answers into `muse.tape.json`. Only what is not there yet is asked and paid for, so you can run it after every change. Your tests hear the answers [without a network](./testing.md).

- `--again` asks everything again, after a new version of a model.
- `--tidy` forgets what no example and no run asks for any more. When something went wrong it forgets nothing, because then not everything was asked.
- `muse record fact` asks only for this prompt, or this run.

The tape is written after every answer. So whoever presses Ctrl-C loses only the questions that are under way. When nobody can write the file, nobody is asked.

A run has to ask the `Muse` that it gets. One that asks the `Muse` of your app spends without a limit, and nothing of it is on the tape, so `record` names it and ends with 1.

The tape holds what a model has said, so it holds what your users would see. Record with examples that anybody may read.

## Is it still good?

```sh
muse eval --most 0.50
```

```text
fact: 40 good, for $0.0124.
           last time  now
  done     1.00       1.00       same
  short    0.95       0.70       worse
  repeats  0.05       0.05       same
  usd      $0.00031   $0.000274  better
  took     812 ms     790 ms     same
```

The first time it writes the numbers into `muse.eval.json`, and later it compares. When one of them is worse, or no answer was good, it ends with 1, so it can stop a change that makes a prompt bad. A slow provider alone does not. `--keep` says that these are the numbers to compare with from now on, and `--show` prints what a measure did not like.

`--tape` asks `muse.tape.json` and not your models. That is free, and it says whether a new measure would have liked the old answers. A measure that throws ends it, because nobody knows then what this prompt has cost. The numbers of the ones before stay, because each prompt is written before the next one is asked.

Numbers with an answer missing are never kept. A model that was busy says nothing about a prompt, and every later run would look better or worse than it is. So then it ends with 1.

What the measures are, and how much a difference has to be, is in [Is it still good?](./evals.md).

## What a model does wrong

```sh
muse attack
muse stress writeFact --times 1000
```

Both play your `runs` with the answers of `good`, and with everything else that can happen. They need no key and cost nothing, so they belong into your CI. [Testing](./testing.md) says what they try.

A run gets a `Muse` and has to ask with that one. A function that imports the `Muse` of your app would ask your real models here.

## What it has cost

```sh
muse cost --last 30d
```

```text
fact   writer  $1.24    4133 attempts
title  backup  $0.0312  101 attempts   and 2 whose cost nobody knows
$1.2712 in 30d.
```

That needs a `Muse` with [`costs`](./money.md), such as the ones of `muse-postgres` and `muse-d1`.

## What your app needs to start

- `--env .env` reads a file before your config, for keys and addresses.
- `--config other.ts` takes another file. The tape and the numbers stand beside it.
- Node runs your TypeScript as it is, and finds files without their ending and the `paths` of your tsconfig. An app that needs more, such as one with `enum`, says so: `NODE_OPTIONS="--import tsx" npx muse cost`.

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

const { model } = createMockModel();

const fact = prompt({
  input: z.object({ topic: z.string() }),
  output: z.object({ title: z.string(), text: z.string() }),
  models: ["writer", "backup"],
  maxTokens: 250,
  write: ({ topic }) => `One fact about ${topic}`,
});

export const muse = new Muse({
  models: { writer: model, backup: model },
  prompts: { fact },
});

/** It asks with the `Muse` that it gets, so a test can give it another one. */
export const writeFact = async ({ ask }: Pick<typeof muse, "ask">) => {
  const answer = await ask.fact({ topic: "space" });

  if (answer.status !== "done") {
    return "No fact today";
  }

  return answer.data.text;
};
```
