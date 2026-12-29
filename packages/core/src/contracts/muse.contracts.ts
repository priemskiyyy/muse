import { prompts } from "src/laws/prompts.fixture";
import { createMockModel } from "src/mock";
import { createBudget, image, Muse, prompt, say, untrusted } from "src/index";
import type {
  Answer,
  Budget,
  DescribedSchema,
  Model,
  MuseErrorCode,
  Store,
} from "src/index";
import { match } from "ts-pattern";
import { z } from "zod";

declare const signal: AbortSignal;
declare const maybeSignal: AbortSignal | undefined;
declare const maybeFor: string | undefined;
declare const store: Store;
declare const budget: Budget;
declare const code: MuseErrorCode;

const { model } = createMockModel();
const models = { writer: model, backup: model };
const muse = new Muse({ models, prompts });

const readPlain = async () =>
  match(await muse.ask.fact({ topic: "space" }))
    .with({ status: "done" }, ({ data }) => data.title.trim())
    .with({ status: "invalid" }, ({ issues }) => issues.join())
    .with({ status: "too expensive", because: "budget" }, () => "budget")
    .with({ status: "too expensive", because: "most" }, () => "most")
    .with({ status: "too expensive", because: "no price" }, () => "no price")
    .with({ status: "unavailable" }, ({ again }) => again.in)
    .with({ status: "refused" }, { status: "cut off" }, () => "")
    .exhaustive();

const readKept = async () => {
  const answer = await muse.ask.fact({ topic: "space" }, { for: "fact:42" });

  return match(answer)
    .with({ status: "running" }, ({ until }) => until.toISOString())
    .with({ status: "done" }, ({ data }) => data.text)
    .with(
      { status: "invalid" },
      { status: "too expensive" },
      { status: "unavailable" },
      { status: "refused" },
      { status: "cut off" },
      ({ cost }) => `${cost.usd}`,
    )
    .exhaustive();
};

const readStopped = async () => {
  const answer = await muse.ask.cut("scene", { signal });

  if (answer.status === "stopped") {
    return answer.cost.tokens?.in;
  }

  if (answer.status === "done") {
    return (
      { keep: 1, drop: 0 } satisfies { [What in "keep" | "drop"]: 0 | 1 }
    )[answer.data];
  }

  return null;
};

// Whoever may have given one has to handle what may come of it.
const readMaybe = async () => {
  const answer = await muse.ask.fact(
    { topic: "space" },
    {
      ...(maybeSignal === undefined ? {} : { signal: maybeSignal }),
      ...(maybeFor === undefined ? {} : { for: maybeFor }),
    },
  );

  if (answer.status === "stopped") {
    return answer.cost.usd;
  }

  if (answer.status === "running") {
    return answer.until.getTime();
  }

  return null;
};

const readStream = () => {
  const run = muse.stream.fact({ topic: "space" }, { signal });
  const state = run.get();

  if (state.status === "writing") {
    return state.partial?.title?.trim();
  }

  if (state.status === "stopped") {
    return state.cost.usd;
  }

  return null;
};

// A model types into the middle of a word.
const readWord = () => {
  const state = muse.stream.cut("scene").get();

  if (state.status === "writing") {
    return state.partial?.slice(1);
  }

  return null;
};

export const reads = [
  readPlain,
  readKept,
  readStopped,
  readMaybe,
  readStream,
  readWord,
];

const video = muse.budget({ usd: 0.5 });

video.budget.spent().toFixed(2);
video.budget.left().toFixed(2);
muse.budget(createBudget({ usd: 1 })).budget.spent();
await video.ask.cut("scene");
await muse.budget(budget).ask.cut("scene");
await muse.quote.fact({ topic: "space" });
new Muse({ models, prompts, store, now: () => 0 });

export const longer = prompt({
  input: z.object({ topic: z.string(), day: z.coerce.date() }),
  output: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("a"), one: z.number() }),
    z.object({ kind: z.literal("b"), two: z.string() }),
  ]),
  models: ["writer", "backup"],
  maxTokens: 1,
  timeout: "1.5m",
  repair: 1,
  next: ["cut off"],
  checks: [
    ({ data, input }) => {
      if (data.kind === "a" && data.one > input.day.getTime()) {
        return "Too late";
      }

      return null;
    },
  ],
  write: ({ day, topic }) => [
    say(topic),
    image("https://example.com/a.png"),
    untrusted(day.toISOString()),
  ],
});

export const isMistake: { [Code in MuseErrorCode]: boolean } = {
  "bad input": true,
  "bad prompt": true,
  "bad model": true,
  "bad budget": true,
  "another input": true,
};

export const mistake = isMistake[code];

export const echo: Model = {
  price: null,
  ask: async ({ say: parts }) => ({
    status: "said",
    value: parts,
    cost: { usd: null, tokens: null },
  }),
};

const answer = await muse.ask.fact({ topic: "space" });
const kept = await muse.ask.fact({ topic: "space" }, { for: "1" });
const stoppable = await muse.ask.fact({ topic: "space" }, { signal });

// @ts-expect-error nobody has said what it is for, so it never runs somewhere else
export const cannotRun = answer.status === "running";

// @ts-expect-error nobody can stop it, so it is never stopped
export const cannotStop = answer.status === "stopped";

// @ts-expect-error still nobody can stop it
export const cannotStopKept = kept.status === "stopped";

// @ts-expect-error a stop has nothing to do with another server
export const cannotRunStoppable = stoppable.status === "running";

// @ts-expect-error only `done` has data
export const early = answer.data;

export const forgetful = (one: Answer<string>) =>
  match(one)
    .with({ status: "done" }, () => 1)
    .with({ status: "invalid" }, { status: "refused" }, () => 2)
    .with({ status: "too expensive" }, () => 3)
    // @ts-expect-error `cut off` and `unavailable` are missing
    .exhaustive();

// @ts-expect-error there is no such prompt
await muse.ask.poem({ topic: "space" });

// @ts-expect-error a wrong name of a field
await muse.ask.fact({ about: "space" });

// @ts-expect-error a wrong type of a field
await muse.ask.fact({ topic: 5 });

// @ts-expect-error it needs an input
await muse.ask.fact();

// @ts-expect-error there is no such option
await muse.ask.fact({ topic: "space" }, { id: "1" });

// @ts-expect-error a misspelled `signal` stops nothing, also beside an option that is right
await muse.ask.fact({ topic: "space" }, { for: "1", singal: signal });

// @ts-expect-error a stream is not kept
muse.stream.fact({ topic: "space" }, { for: "1" });

// @ts-expect-error a part of it may not be there yet
export const maybe = muse.stream.fact({ topic: "space" }).get().partial.title;

// @ts-expect-error `writer` is not in `models`
new Muse({ models: { backup: model }, prompts });

// @ts-expect-error a budget is in dollars
muse.budget({ eur: 1 });

// @ts-expect-error a budget of your own has no `spent`
muse.budget(budget).budget.spent();

const base = {
  input: z.object({ topic: z.string() }),
  output: z.object({ text: z.string() }),
  maxTokens: 1,
};

// @ts-expect-error without `maxTokens` nobody can say what it may cost
prompt({
  input: base.input,
  output: base.output,
  models: ["writer"],
  write: () => "",
});

// @ts-expect-error nobody would be asked
prompt({ ...base, models: [], write: () => "" });

// @ts-expect-error the input has no such field
prompt({ ...base, models: ["writer"], write: ({ about }) => about });

// @ts-expect-error a duration has a unit
prompt({ ...base, models: ["writer"], timeout: "60", write: () => "" });

// @ts-expect-error a stop is a stop, and not a reason for the next model
prompt({ ...base, models: ["writer"], next: ["stopped"], write: () => "" });

prompt({
  ...base,
  models: ["writer"],
  // @ts-expect-error the output has no such field
  checks: [({ data }) => data.title],
  write: () => "",
});

prompt({
  ...base,
  models: ["writer"],
  // @ts-expect-error a check says what is wrong, in words
  checks: [({ data }) => data.text.length > 3],
  write: () => "",
});

const silent: Omit<DescribedSchema, "~standard"> & {
  "~standard": Omit<DescribedSchema["~standard"], "jsonSchema">;
} = z.string();

// @ts-expect-error the output has no JSON Schema
prompt({ ...base, output: silent, models: ["writer"], write: () => "" });
