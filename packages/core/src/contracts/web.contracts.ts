import type { prompts } from "src/laws/prompts.fixture";
import { createClient } from "src/client";
import type { Client, ClientFetch } from "src/client";
import { createMockClient } from "src/mock";
import type { Model, Models } from "src/index";
import { serve } from "src/server";
import type { Server } from "src/server";
import { createPublicAnswers } from "src/testing";
import { Muse } from "src/utils/Muse";
import { prompt } from "src/utils/prompt";
import { match } from "ts-pattern";
import { z } from "zod";

type User = { id: string; plan: "free" | "pro" };

declare const muse: Muse<Models, typeof prompts>;
declare const writer: Model;
declare const request: Request;
declare const signal: AbortSignal;
declare const fetchWithToken: ClientFetch;

const open = serve({ muse, open: ["fact", "day"] });

const dated = serve({
  muse: new Muse({
    models: { writer },
    prompts: {
      report: prompt({
        input: z.object({ from: z.iso.date(), until: z.date().optional() }),
        output: z.object({
          text: z.string(),
          tags: z.array(z.string()).transform((tags) => new Set(tags)),
        }),
        models: ["writer"],
        maxTokens: 100,
        write: ({ from }) => from,
      }),
    },
  }),
  open: ["report"],
});

const keeping = serve({
  muse,
  open: ["fact", "cut"],
  budget: ({ plan }: User) => ({ usd: plan === "free" ? 0.01 : 1 }),
  for: ({ id }, question) => {
    if (question.prompt === "cut") {
      return `${id}:${question.input}`;
    }

    return `${id}:${question.input.topic}`;
  },
});

export const own = open.respond(request, { prompt: "fact" });

export const theirs = keeping.respond(request, {
  prompt: "fact",
  context: { id: "1", plan: "pro" },
});

const page = createClient<typeof open>({ url: "/muse", fetch: fetchWithToken });
const other = createClient<typeof keeping>({ url: "/muse", fetch });

export const plain: Client<typeof open> = page;

export const show = async () =>
  match(await other.ask.fact({ topic: "space" }, { signal }))
    .with({ status: "done" }, ({ data }) => data.title.trim())
    .with(
      { status: "unavailable" },
      { status: "running" },
      ({ again }) => again.in,
    )
    .with({ status: "bad input" }, ({ issues }) => issues.join())
    .with(
      { status: "invalid" },
      { status: "refused" },
      { status: "cut off" },
      { status: "too expensive" },
      { status: "stopped" },
      ({ status }) => status,
    )
    .exhaustive();

export const watch = () => {
  const run = page.stream.day("2027-01-10");
  const state = run.get();

  if (state.status === "writing") {
    // What the model writes is a text, and what the schema makes of it is a number.
    return state.partial?.day?.trim();
  }

  if (state.status === "done") {
    return state.data.day.toFixed();
  }

  return state.status;
};

const mock = createMockClient<typeof open>();

mock.write("fact", { title: "Mo" });
mock.answer("fact", { status: "done", data: { title: "Moon", text: "" } });

for (const answer of Object.values(createPublicAnswers({ day: 10 }))) {
  mock.answer("day", answer);
}

export const wide: Server = open;

const { ask: askForDates } = createClient<typeof dated>({ url: "/muse" });

export const report = askForDates.report({ from: "2026-12-28" });

// @ts-expect-error A prompt that is not in the Muse cannot be open.
serve({ muse, open: ["poem"] });

// @ts-expect-error Whoever chooses a budget has to know who asks.
export const unknown = keeping.respond(request, { prompt: "fact" });

// @ts-expect-error The server is a type that somebody has to give, or nobody knows any prompt.
createClient({ url: "/muse" });

// @ts-expect-error The same is so for a mock.
createMockClient().answer("fact", { status: "refused" });

export const refused = async () => {
  // @ts-expect-error JSON would carry this date as a text, and the server would refuse it every time.
  await askForDates.report({ from: "2026-12-28", until: new Date() });

  const dates = await askForDates.report({ from: "2026-12-28" });

  if (dates.status === "done") {
    // @ts-expect-error JSON has no word for a set, so it arrives empty and has no size.
    dates.data.tags.size.toFixed();
  }

  // @ts-expect-error A prompt that is not open is not in the client.
  await page.ask.cut("scene");

  const answer = await page.ask.fact({ topic: "space" });

  // @ts-expect-error A stranger hears no price.
  const { cost } = answer;

  // @ts-expect-error A stranger does not hear which model it was.
  const { model } = answer;

  // @ts-expect-error A server that keeps nothing has nothing that runs.
  const isRunning = answer.status === "running";

  // @ts-expect-error Nobody can stop it without a signal.
  const isStopped = answer.status === "stopped";

  return { cost, model, isRunning, isStopped };
};

// @ts-expect-error A server that keeps nothing never says `running`.
mock.answer("fact", { status: "running", again: { in: "5s" } });

// @ts-expect-error The answer has the shape of the prompt.
mock.answer("fact", { status: "done", data: { title: "Moon" } });
