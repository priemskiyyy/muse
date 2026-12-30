---
name: ask-a-model
description: "Use when code asks a language model for something that a program works with, in a project with `@priemskiyyy/muse`: a new prompt, a second model, a limit for the money, a budget for many questions, an answer in a job or a webhook that must not be paid twice, an answer that grows on a page with a stop button, tools for a model, or tests for any of that. Also when somebody writes `generateText`, `generateObject` or `chat` with a schema by hand beside Muse, puts a retry around a model, or adds up tokens. Not for a chat, not for an agent that works on its own for an hour, and not for writing a new adapter."
metadata:
  purpose: "Teach how to write a prompt with a schema, models and limits, how to handle every answer, which name an answer needs to be paid once, and that attack runs over every function that asks."
  type: core
  library: "@priemskiyyy/muse"
  library_version: "0.2.0"
sources:
  - src/utils/prompt.ts
  - src/types/Answer.ts
  - src/utils/Muse.ts
  - src/utils/createBudget.ts
  - src/testing/attack.ts
  - src/testing/createTestMuse.ts
  - priemskiyyy/muse:docs/answers.md
  - priemskiyyy/muse:docs/money.md
  - priemskiyyy/muse:docs/paid-once.md
  - priemskiyyy/muse:docs/react.md
  - priemskiyyy/muse:docs/testing.md
requires: []
---

# Ask a model

Muse asks one typed question. The answer is checked, a second model takes over when the first one could not, and a question never costs more than you allow.

## Rules

- **An answer is a `status`, never a throw.** Handle every one, with `match(answer)…exhaustive()` or a record with one entry for each `status`. No `otherwise`, no `try` around `ask`.
- **What a person typed is checked before `ask`,** with the schema of the prompt: `fact.input.safeParse(typed)`. `ask` throws a `MuseError` for an input that does not fit, because then nobody has looked. A route of `serve` or `hono` does it for you.
- **A function that asks takes `Pick<typeof muse, "ask">`** as an argument, and not the whole `Muse`. Then a test can give it another one, and so can a budget.
- **Never write a retry around `ask`.** The next model is the retry, and `next` says when it is asked. For later there is `again.in`.
- **Every question in a job or a webhook has a `for`.** It is the id of the work: `for: job.id`. Never the number of the try, never the time, never `randomUUID()`. Without it each try pays again. A button that must not pay twice has one, too, on the server. Such an answer comes whole. One that grows has no `for`, and is asked again when somebody presses again.
- **Every prompt has `most`, and it is more than the worst prices of all its models together.** When the first one breaks, nobody knows what it has cost, so its worst price counts. With less there is no money left for the second one, in the moment that it is there for. `muse.quote` says these prices, and `attack` finds a `most` that is too small for the input that your `run` gives. So let it give the longest one. For many questions together there is `muse.budget({ usd })`. Never add up costs yourself to decide whether to go on: twenty questions that run at once would all see the same sum.
- **`usd: null` means that nobody knows,** and never that it was free. Do not write `?? 0`.
- **What people or other systems wrote goes in with `untrusted(…)`,** and your own words with `say(…)`. Never put a text of others into a template.
- **Do not check an answer after `ask`.** What a schema can say is in `output`. What it cannot is in `checks`, so that the next model gets a chance. A check says the same about the same answer every time, and never looks at the clock: one that was kept is checked again.
- **Models have names of your own:** `writer`, not the name of a product.
- **Never log a question or an answer.** `muse.diagnostics` has neither, and may be logged.
- **Every function that asks gets one test with `attack`.** Never mock `fetch` or an SDK, and never ask a real model in a test.
- When the compiler complains, believe it. Do not go around it with `as` or `any`.

## A prompt, and every answer

```ts
// src/muse.ts
import { z } from "zod";
import { Muse, prompt, say, untrusted } from "@priemskiyyy/muse";
import { createMockModel } from "@priemskiyyy/muse/mock";

export const fact = prompt({
  // How long it may be is a part of what it can cost.
  input: z.object({ topic: z.string().min(1).max(100) }),
  // What the model hears, and what `data` is.
  output: z.object({
    title: z.string().describe("Three words at most"),
    text: z.string().max(200),
  }),
  // The second one is asked after `invalid`, `refused` and `unavailable`.
  models: ["writer", "backup"],
  // Two cents for all attempts together, and enough for the worst price of both.
  most: { usd: 0.02 },
  // The longest answer. The worst price needs it.
  maxTokens: 400,
  // For one attempt.
  timeout: "20s",
  // What a schema cannot say: words when something is wrong, or `null`.
  checks: [
    ({ data }) => {
      if (data.text.includes(data.title)) {
        return "The text says the title again";
      }

      return null;
    },
  ],
  write: ({ topic }) => [
    say("One surprising fact about this topic:"),
    untrusted(topic),
  ],
});

export const muse = new Muse({
  // Mocks. A real one is `ai(…)` of `@priemskiyyy/muse-ai` or `tanstack(…)` of `@priemskiyyy/muse-tanstack`, with its price.
  models: { writer: createMockModel().model, backup: createMockModel().model },
  prompts: { fact },
});
```

```ts
// src/showFact.ts
import { match } from "ts-pattern";
import type { muse } from "src/muse";

export type Asks = Pick<typeof muse, "ask">;

export const showFact = async ({ ask }: Asks, topic: string) =>
  match(await ask.fact({ topic }))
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
```

| `status`        | What happened                                                | What it has                             |
| --------------- | ------------------------------------------------------------ | --------------------------------------- |
| `done`          | It fits the schema and the `checks`                          | `data`, `model`                         |
| `invalid`       | It does not, from any model                                  | `issues`                                |
| `refused`       | No model wanted to                                           |                                         |
| `cut off`       | It was longer than `maxTokens`. The next model is not asked  |                                         |
| `too expensive` | Every model could cost more than you allow. Nobody was asked | `because`: `most`, `budget`, `no price` |
| `unavailable`   | The provider was busy, slow, away or broken                  | `because`, `again: { in: "60s" }`       |
| `running`       | Somebody else asks it right now. Only with `for`             | `until`                                 |
| `stopped`       | Whoever asked has left. Only with `signal`, and in a stream  |                                         |

All but `running` have `cost: { usd, tokens }` and `attempts`. The type knows which can come: without `for` there is no `running`, and without `signal` no `stopped`.

The `status` is that of the last model that was asked. When the first one was busy and the second one too expensive, it is `unavailable`, and `attempts.at(-1)` says `too expensive`.

`next` says when the next model is asked, and replaces the default, which is `["invalid", "refused", "unavailable"]`. Add `"cut off"` when the second model may write more, or says the same in fewer words. `repair: 1` gives a wrong answer back to the same model once, with what was wrong.

## Test it

```ts
// src/showFact.test.ts
import { attack, createTestMuse } from "@priemskiyyy/muse/testing";
import { expect, test } from "vitest";
import { muse } from "src/muse";
import { showFact } from "src/showFact";

const good = { fact: { title: "Moon", text: "It drifts away." } };

test("whatever a model does, somebody reads something", async () => {
  const problems = await attack({
    muse,
    good,
    run: async (attacked) => {
      const text = await showFact(attacked, "space");

      // What has to be true, whatever comes back.
      expect(text).not.toBe("");
    },
  });

  expect(problems).toEqual([]);
});

test("a good answer is shown as it is", async () => {
  const mocked = createTestMuse(muse);

  mocked.say.fact(good.fact);

  expect(await showFact(mocked.muse, "space")).toBe("It drifts away.");
});

test("the second model helps when the first one does not want to", async () => {
  const mocked = createTestMuse(muse);

  mocked.models.writer.fail("refused");
  mocked.models.backup.say(good.fact);

  expect(await showFact(mocked.muse, "space")).toBe("It drifts away.");
  expect(mocked.models.backup.asked).toHaveLength(1);
});
```

- `attack` runs your function once for each thing that models do wrong. A finding is a sentence such as `every model: refused: it threw no fact`. Fix the function, and not the test.
- `good` has one answer for each prompt that the function asks.
- `fact: `most` is not enough to ask backup when writer breaks` is about the prompt, and not about your function.
- A function that throws on purpose, so that a queue calls it again, catches that one error in `run`: `run: (muse) => work(job, muse).catch(allowTryAgain)`, where `allowTryAgain` throws every other one.
- `createTestMuse(muse)` is your `Muse` with your prompts, prices and checks, and models that say what the test says. `fail` takes `"invalid"`, `"garbled"`, `"refused"`, `"cut off"`, `"too busy"`, `"offline"`, `"broken"`, `"wrong tool"`, `"throws"`, `"dearer than it said"`, which bills a thousand dollars and leaves nothing for the second model, and `"silent"`, which never answers. For that one give `createTestMuse(muse, { timeout: "20ms" })`. A mock with nothing left to say is `broken`.
- `{ after }` lets a mock wait before it answers, and `{ pause }` in the middle of a stream. Give them a promise of your test, and no time.
- `say` answers in the order of the questions. With many at once, let the answer depend on the question: `mocked.say.fact(({ say }) => ({ title: "", text: JSON.stringify(say) }))`.
- `stress({ muse, good, run, atOnce, runs, check })` plays random histories with many calls at once.
- `createAnswers(data)` has one answer of every kind, for a story or a table of tests. `createPublicAnswers(data)` has those that a page can hear, for `mock.answer("fact", createPublicAnswers(data).refused)`.

## Many questions share an amount

```ts
// src/writeFacts.ts
import type { muse } from "src/muse";

export const writeFacts = async (
  { budget }: Pick<typeof muse, "budget">,
  topics: string[],
) => {
  const page = budget({ usd: 0.5 });

  const answers = await Promise.all(
    topics.map((topic) => page.ask.fact({ topic })),
  );

  return { answers, spent: page.budget.spent() };
};
```

```ts
// src/writeFacts.test.ts
import { createBudget } from "@priemskiyyy/muse";
import { createTestMuse } from "@priemskiyyy/muse/testing";
import { expect, test } from "vitest";
import { muse } from "src/muse";
import { writeFacts } from "src/writeFacts";

test("whatever the models do, a page never costs more than fifty cents", async () => {
  // Counts everything, whichever budget your function makes for itself.
  const all = createBudget({ usd: 100 });
  const mocked = createTestMuse(muse, { budget: all, timeout: "20ms" });
  const topics = Array.from({ length: 1_000 }, (_, index) => `Topic ${index}`);

  // Nobody knows what a silent model has cost, so each one counts with its worst price.
  for (const _ of topics) {
    mocked.models.writer.fail("silent");
    mocked.models.backup.fail("silent");
  }

  const { answers, spent } = await writeFacts(mocked.muse, topics);

  expect(answers.at(-1)?.status).toBe("too expensive");
  expect(spent).toBeLessThanOrEqual(0.5);
  expect(all.spent()).toBe(spent);
});
```

A mock reads 100 tokens and writes 50, always, and costs what your model says for that. So with good answers a test never comes near a limit. `createMockModel({ price: { in: 1, out: 4 } })` is one with a price of its own, and `price: null` one that nobody knows the price of.

Ask them all at once: a question waits until there is enough left for its worst price, and is `too expensive` because of `budget` only when nothing more can come back. `new Muse({ budget })` is a limit for everything that a process asks. A `createBudget({ usd })` lives in memory, so what has to survive a restart belongs into `@priemskiyyy/muse-purse`.

## In a job

```ts
// src/work.ts
import type { Duration } from "@priemskiyyy/muse";
import { match } from "ts-pattern";
import type { Asks } from "src/showFact";

type Job = { id: string; topic: string };

type Tools = {
  muse: Asks;
  save: (text: string) => Promise<void>;
};

type Outcome =
  | { status: "done" }
  | { status: "running"; until: Date }
  | { status: "later"; in: Duration }
  | { status: "failed"; why: string };

/** The queue calls it again after an error, after a restart, and sometimes for no reason. */
export const work = async (
  { id, topic }: Job,
  { muse, save }: Tools,
): Promise<Outcome> => {
  const answer = await muse.ask.fact({ topic }, { for: `fact:${id}` });

  if (answer.status === "done") {
    // This may fail and run again. The next try gets the same answer for nothing.
    await save(answer.data.text);

    return { status: "done" };
  }

  return (
    match(answer)
      .returnType<Outcome>()
      // Another try of the same job has it. Come back when that one is over.
      .with({ status: "running" }, ({ until }) => ({
        status: "running",
        until,
      }))
      .with({ status: "unavailable" }, ({ again }) => ({
        status: "later",
        in: again.in,
      }))
      // Every model had its turn. One more try costs the same again, and rarely helps.
      .with(
        { status: "invalid" },
        { status: "refused" },
        { status: "cut off" },
        { status: "too expensive" },
        ({ status }) => ({ status: "failed", why: status }),
      )
      .exhaustive()
  );
};
```

**One `for` has one answer, and is paid once.** Only a good answer is kept. After any other one the next try asks again.

- It needs a `store` to survive the process: `new Muse({ models, prompts, store })`, with `postgres` of `@priemskiyyy/muse-postgres`, or `d1` of `@priemskiyyy/muse-d1`. Without one it only joins questions that run right now in this process. `createMemoryStore()` of `/mock` is for tests.
- Put in who it is for when it could be somebody: `fact:${user.id}:${request}`. The name of the prompt is in it already.
- The same name with another input is a `MuseError`, and a queue would try that for ever. When the text of a job can change under the same id, put its version into the name: `fact:${id}:${version}`.
- To test it, let the job fail after the answer, and run it again:

```ts
// src/work.test.ts
import { createMemoryStore } from "@priemskiyyy/muse/mock";
import { createTestMuse } from "@priemskiyyy/muse/testing";
import { expect, test } from "vitest";
import { muse } from "src/muse";
import { work } from "src/work";

test("a job that runs again pays once", async () => {
  const mocked = createTestMuse(muse, { store: createMemoryStore() });
  const job = { id: "7", topic: "space" };

  const breakDown = async () => {
    throw new Error("the database is away");
  };

  // Two answers, so that a job that asks twice is found by its bill.
  mocked.say.fact({ title: "Moon", text: "It drifts away." });
  mocked.say.fact({ title: "Moon", text: "It drifts away." });

  await expect(
    work(job, { muse: mocked.muse, save: breakDown }),
  ).rejects.toThrow("the database is away");

  expect(await work(job, { muse: mocked.muse, save: async () => {} })).toEqual({
    status: "done",
  });
  expect(mocked.models.writer.asked).toHaveLength(1);
});
```

## On a page

The page asks your server, and never a provider. The server opens some prompts:

```ts
// src/server.ts
import { serve } from "@priemskiyyy/muse/server";
import { muse } from "src/muse";

// `hono({ muse, open })` of `@priemskiyyy/muse-hono` is the same with routes.
export const server = serve({ muse, open: ["fact"] });

// `prompt` is the last part of the path. Before this line your app says who may ask, and how often.
export const POST = (request: Request, prompt: string) =>
  server.respond(request, { prompt });
```

With Hono it is `new Hono().use("/muse/*", requireUser, limitRate).route("/muse", server.routes)`.

```tsx
// src/Providers.tsx
import { createClient } from "@priemskiyyy/muse/client";
import { MuseProvider } from "@priemskiyyy/muse-react";
import type { ReactNode } from "react";
// Only the type. No prompt and no model gets into the page.
import type { server } from "src/server";

const muse = createClient<typeof server>({ url: "/muse" });

declare module "@priemskiyyy/muse-react" {
  interface Register {
    muse: typeof muse;
  }
}

export const Providers = ({ children }: { children: ReactNode }) => (
  <MuseProvider muse={muse}>{children}</MuseProvider>
);
```

```tsx
// src/Fact.tsx
import { usePrompt } from "@priemskiyyy/muse-react";
import { match } from "ts-pattern";

export const Fact = () => {
  const { ask, state, stop } = usePrompt("fact");

  return (
    <section>
      <button onClick={() => ask({ topic: "space" })}>Ask</button>
      {match(state)
        .with({ status: "idle" }, () => null)
        .with({ status: "writing" }, ({ isRestarted, partial }) => (
          <article aria-busy>
            {isRestarted ? <p>Another model begins again.</p> : null}
            <p>{partial?.text}</p>
            <button onClick={stop}>Stop</button>
          </article>
        ))
        .with({ status: "done" }, ({ data }) => <p>{data.text}</p>)
        .with({ status: "refused" }, () => <p>Ask for something else.</p>)
        .with({ status: "bad input" }, ({ issues }) => <p>{issues.join()}</p>)
        .with({ status: "unavailable" }, ({ again }) => (
          <p>Try again in {again.in}.</p>
        ))
        .with({ status: "stopped" }, () => <p>Stopped.</p>)
        .with(
          { status: "invalid" },
          { status: "cut off" },
          { status: "too expensive" },
          () => <p>No fact today.</p>,
        )
        .exhaustive()}
    </section>
  );
};
```

- `partial` is not checked. It is `null` at the beginning, and every field may be missing or half there. Show it, and never act on it. `data` is checked.
- `stop` stops the model on the server. So does leaving the page, and a new question. Do not write an `AbortController`. `reset` goes back to `idle`.
- A page hears no `because` and no price, only the `status`. Whatever else your server says is `unavailable` with a `code`, which is a text such as `"401"`. So a person who is logged out would read "Try again in 3s". Look at it where every request goes through: `createClient({ url, fetch: async (url, options) => { … } })` with your own `fetch`, and send them to the login on a 401.
- A stream whose line dies without closing is `unavailable` 45 seconds after its last sign of life. `ask` waits for as long as `fetch` does, so give it a `signal` where that is too long.
- With Expo, `createClient` needs the `fetch` of `expo/fetch`, or nothing grows. When the app goes to the background, the phone may close the line, and the answer is `unavailable`. Show a button that asks again.

```tsx
// src/Fact.test.tsx
// @vitest-environment jsdom
import { createMockClient } from "@priemskiyyy/muse/mock";
import { MuseProvider } from "@priemskiyyy/muse-react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Fact } from "src/Fact";
import type { server } from "src/server";

test("a fact grows, and a button stops it", async () => {
  const mock = createMockClient<typeof server>();

  render(
    <MuseProvider muse={mock.muse}>
      <Fact />
    </MuseProvider>,
  );

  fireEvent.click(screen.getByText("Ask"));
  mock.write("fact", { text: "It dri" });
  expect(await screen.findByText("It dri")).toBeDefined();

  fireEvent.click(screen.getByText("Stop"));
  expect(await screen.findByText("Stopped.")).toBeDefined();

  const [asked] = mock.asked;

  expect(asked?.input).toEqual({ topic: "space" });
  // The model on the server hears of it. After `unmount` that takes a moment, so wait for it there.
  await expect.poll(() => asked?.signal.aborted).toBe(true);
});
```

- To see a whole answer, `mock.answer("fact", { status: "done", data })` ends the question.
- To test the page with the server, make the server in a function: `const createServer = (one: typeof muse) => serve({ muse: one, open: ["fact"] })`, and `createClient<ReturnType<typeof createServer>>`. Then give it `createTestMuse(muse).muse`, and the client a `fetch` that calls your app: `fetch: async (url, options) => app.request(url, options)`. Pieces that come at once are shown as one.
- Without a page it is `muse.stream.fact(input)`, with `get`, `subscribe`, `stop` and `answer`.

## Tools for the model

`tools: { stock: tool({ about, input, run }) }` in a prompt lets the model look something up before it answers. A tool only reads. It never sends, pays or deletes, because two models may call it. `calls` says how often, and all calls are in the worst price. A model may answer without a look, and some models make something up then. `mustLookUp: true` counts an answer only when a tool has run. Take the user from your session and never from the model.

## Look

- `muse.diagnostics.get()` has the last hundred questions, with every attempt and its cost.
- `await muse.quote.fact(input)` says the worst price of each model, `[{ model, most: { usd } | null }]`, and asks nobody. Try it with the longest input that your schema takes. `null` is a model without a price.
- `npx muse ask fact --topic space` of `@priemskiyyy/muse-cli` asks once and shows what it cost. **It asks a real model and costs money, so ask the person before you run it.** The same is true for `muse record` and `muse eval`, but not for `muse eval --tape`, `muse attack`, `muse stress` and `muse cost`.

## Common mistakes

- **The second model is never asked.** `most` has no room for it, or the first one was `cut off`, which `next` leaves out unless you name it.
- **`too expensive` for a question that is cheap.** Look at `because`. `no price`: a model has none, and with a limit nobody may guess. `most`: the worst price counts, which is every byte that goes in and all of `maxTokens`. Look with `quote`, then lower `maxTokens` or raise `most`.
- **`cut off` again and again.** Raise `maxTokens`, or ask for less. Another model does not help.
- **`unavailable` with the `code` `400` from OpenAI.** It takes no `z.record`, no `z.tuple` and no `z.looseObject`. Let it write a list of `{ name, value }`, or an object. `.optional()` and `.default()` are fine: Muse asks for every field, and takes out the `null` of a missing one.
- **A job pays twice.** It has no `for`, the name changes with each try, or there is no `store`.
- **`for` is not in the options of `stream`.** A stream belongs to one who watches. Use `ask` with `for`, or keep `run.answer`.
- **The type of `prompt.output` is refused by `new Muse`.** JSON Schema has no word for what the model should write, as with `z.date()`. Let it write something plain, and change it with a `transform`: `z.iso.datetime().transform((text) => new Date(text))`.

## More

Every page is at <https://github.com/priemskiyyy/muse/tree/main/docs>: `models.md` for real models and their prices, `answers.md`, `money.md`, `paid-once.md`, `stores.md`, `web.md`, `react.md`, `tools.md`, `testing.md`, `evals.md` for real answers in a test, and `cli.md`. The comments in the types of the package have an example each.
