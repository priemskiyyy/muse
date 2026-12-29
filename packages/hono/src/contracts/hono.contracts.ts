import { createClient } from "@priemskiyyy/muse/client";
import type { Context } from "hono";
import { hono } from "src/index";
import type { createApp } from "src/utils/createApp.fixture";
import { match } from "ts-pattern";

type AppEnv = { Variables: { user: { id: string } } };

declare const muse: ReturnType<typeof createApp>["muse"];

const server = hono({ muse, open: ["fact"] });

const keeping = hono({
  muse,
  open: ["fact", "own"],
  budget: (context: Context<AppEnv>) => ({
    usd: context.get("user").id === "" ? 0 : 1,
  }),
  for: (context, question) => {
    if (question.prompt === "own") {
      return question.input.trim();
    }

    return `${context.get("user").id}:${question.input.topic}`;
  },
});

const page = createClient<typeof server>({ url: "/muse" });
const other = createClient<typeof keeping>({ url: "/muse" });

export const show = async () =>
  match(await page.ask.fact({ topic: "space" }))
    .with({ status: "done" }, ({ data }) => data.title)
    .with({ status: "unavailable" }, ({ again }) => again.in)
    .with({ status: "bad input" }, ({ issues }) => issues.join())
    .with(
      { status: "refused" },
      { status: "invalid" },
      { status: "cut off" },
      { status: "too expensive" },
      ({ status }) => status,
    )
    .exhaustive();

// @ts-expect-error A prompt that is not in the Muse cannot be open.
hono({ muse, open: ["poem"] });

// @ts-expect-error A list without a prompt opens nothing.
hono({ muse, open: [] });

// @ts-expect-error The server is a type that somebody has to give, or nobody knows any prompt.
createClient({ url: "/muse" });

export const read = async () => {
  const answer = await page.ask.fact({ topic: "space" });

  // @ts-expect-error A stranger hears no price.
  const { cost } = answer;

  // @ts-expect-error A server that keeps nothing has nothing that runs.
  const isRunning = answer.status === "running";

  const kept = await other.ask.own("text");

  // @ts-expect-error A prompt that is not open is not in the client.
  await page.ask.own("text");

  // @ts-expect-error The input is the one of the prompt.
  await page.ask.fact({ about: "space" });

  return { cost, isRunning, isKept: kept.status === "running" };
};
